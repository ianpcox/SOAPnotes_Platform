import { SOAPNote, LabResult } from '../types';

export class DataFilterService {
  filterForWellnessAdvisor(note: SOAPNote): SOAPNote {
    const filtered = { ...note };

    // Filter lab results - remove exact values, keep status
    if (filtered.soap.objective.labResults) {
      filtered.soap.objective.labResults = this.filterLabResults(
        filtered.soap.objective.labResults
      );
    }

    // Filter assessment - remove detailed diagnoses
    if (filtered.soap.assessment) {
      filtered.soap.assessment = this.filterDiagnosis(filtered.soap.assessment);
    }

    // Filter medications - remove dosages
    if (filtered.soap.plan.treatmentPlan.medications) {
      filtered.soap.plan.treatmentPlan.medications = 
        filtered.soap.plan.treatmentPlan.medications.map(med => ({
          name: med.name,
          frequency: med.frequency,
          route: med.route
          // dosage removed
        }));
    }

    return filtered;
  }

  filterForPatient(note: SOAPNote): SOAPNote {
    // Similar to advisor but with additional restrictions
    const filtered = this.filterForWellnessAdvisor(note);

    // Additional patient-specific filtering if needed
    // e.g., remove provider notes, etc.

    return filtered;
  }

  filterLabResults(labResults: LabResult[]): LabResult[] {
    return labResults.map(result => {
      const filtered: LabResult = {
        testName: result.testName,
        date: result.date,
        status: result.status || this.calculateStatus(result)
      };

      // Remove exact values
      // value, unit, referenceRange removed

      return filtered;
    });
  }

  filterDiagnosis(assessment: SOAPNote['soap']['assessment']): SOAPNote['soap']['assessment'] {
    return {
      generalStatus: this.getGeneralStatus(assessment),
      clinicalImpression: assessment.clinicalImpression,
      riskFactors: assessment.riskFactors
      // diagnosis and differentialDiagnosis removed
    };
  }

  private calculateStatus(result: LabResult): 'below_optimal' | 'optimal' | 'above_optimal' {
    if (!result.value || !result.referenceRange) {
      return 'optimal'; // Default if we can't calculate
    }

    const [min, max] = result.referenceRange.split('-').map(Number);
    const value = result.value;

    if (value < min) {
      return 'below_optimal';
    } else if (value > max) {
      return 'above_optimal';
    } else {
      return 'optimal';
    }
  }

  private getGeneralStatus(assessment: SOAPNote['soap']['assessment']): string {
    // Convert detailed assessment to general status
    if (assessment.diagnosis && assessment.diagnosis.length > 0) {
      return 'needs_attention';
    }
    return 'stable';
  }
}
