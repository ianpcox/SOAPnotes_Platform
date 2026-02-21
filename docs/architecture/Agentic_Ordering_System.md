# Agentic Product Ordering System Architecture

## Executive Summary

This document describes an agentic solution for automatically ordering products (medications, supplements, medical supplies) from pharmacy providers' websites based on SOAP notes. The system uses AI agents to extract prescription information, navigate pharmacy websites, place orders, and manage the entire purchase workflow while maintaining HIPAA compliance and audit trails.

---

## 1. System Overview

### 1.1 Purpose
Automate the product ordering process by:
- Extracting medication/product information from SOAP notes
- Automatically navigating pharmacy provider websites
- Placing orders on behalf of medical providers
- Managing order confirmations, tracking, and fulfillment
- Maintaining complete audit trails for compliance

### 1.2 Key Requirements
- HIPAA compliance for handling PHI
- Multi-pharmacy support (various pharmacy websites)
- Error handling and retry logic
- Order confirmation and tracking
- Integration with SOAP notes system
- Audit logging of all actions
- Human oversight and approval workflows
- Secure credential management

---

## 2. High-Level Architecture

### 2.1 System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    SOAP Notes System                          │
│  (Existing - Provides prescription data)                     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ SOAP Note with Plan
                       │ (Medications, Supplements)
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              Order Management Service                         │
│  - Receives SOAP note updates                                │
│  - Extracts product information                              │
│  - Creates order requests                                    │
│  - Manages order lifecycle                                   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ Order Request
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              Agentic Ordering Engine                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Order Orchestrator                                   │   │
│  │  - Validates order request                            │   │
│  │  - Selects appropriate agent                          │   │
│  │  - Manages workflow                                   │   │
│  └──────────────┬───────────────────────────────────────┘   │
│                 │                                             │
│  ┌──────────────▼───────────────────────────────────────┐   │
│  │  Pharmacy Agent Pool                                  │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐          │   │
│  │  │ CVS      │  │ Walgreens │  │ Amazon    │          │   │
│  │  │ Agent    │  │ Agent    │  │ Pharmacy  │          │   │
│  │  │          │  │          │  │ Agent     │          │   │
│  │  └──────────┘  └──────────┘  └──────────┘          │   │
│  └───────────────────────────────────────────────────────┘   │
│                 │                                             │
│  ┌──────────────▼───────────────────────────────────────┐   │
│  │  Browser Automation Layer                             │   │
│  │  - Puppeteer/Playwright                               │   │
│  │  - Session management                                 │   │
│  │  - Screenshot capture                                │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ HTTP Requests
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              Pharmacy Provider Websites                       │
│  - CVS.com, Walgreens.com, Amazon Pharmacy, etc.             │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Core Components

### 3.1 Order Management Service

**Responsibilities:**
- Monitor SOAP notes for new/updated treatment plans
- Extract medication and product information
- Validate prescription data
- Create order requests
- Manage order lifecycle (pending, processing, completed, failed)
- Handle order confirmations and tracking
- Integrate with SOAP notes system

**Key Functions:**
```typescript
interface OrderManagementService {
  // Monitor SOAP notes for new prescriptions
  monitorSoapNotes(): Promise<void>;
  
  // Extract products from SOAP note plan section
  extractProducts(soapNote: SOAPNote): Product[];
  
  // Create order request
  createOrderRequest(products: Product[], patient: Patient, provider: Provider): OrderRequest;
  
  // Submit order to agentic engine
  submitOrder(orderRequest: OrderRequest): Promise<Order>;
  
  // Update order status
  updateOrderStatus(orderId: string, status: OrderStatus, details: any): Promise<void>;
  
  // Retrieve order tracking
  getOrderTracking(orderId: string): Promise<OrderTracking>;
}
```

### 3.2 Agentic Ordering Engine

**Architecture:**
- **Order Orchestrator:** Central coordinator that manages the ordering workflow
- **Pharmacy Agent Pool:** Specialized agents for each pharmacy provider
- **Browser Automation Layer:** Handles web navigation and interaction

**Order Orchestrator:**
```typescript
interface OrderOrchestrator {
  // Process order request
  processOrder(orderRequest: OrderRequest): Promise<OrderResult>;
  
  // Select appropriate pharmacy agent
  selectPharmacyAgent(pharmacy: PharmacyProvider): PharmacyAgent;
  
  // Validate order before submission
  validateOrder(orderRequest: OrderRequest): ValidationResult;
  
  // Handle errors and retries
  handleError(error: Error, order: Order): Promise<RetryStrategy>;
  
  // Request human approval if needed
  requestApproval(order: Order, reason: string): Promise<ApprovalResult>;
}
```

**Pharmacy Agent Interface:**
```typescript
interface PharmacyAgent {
  // Initialize agent with credentials
  initialize(credentials: PharmacyCredentials): Promise<void>;
  
  // Search for product
  searchProduct(productName: string, dosage?: string): Promise<ProductSearchResult>;
  
  // Add product to cart
  addToCart(product: Product, quantity: number): Promise<CartResult>;
  
  // Proceed to checkout
  proceedToCheckout(cart: Cart): Promise<CheckoutResult>;
  
  // Complete order
  completeOrder(checkout: Checkout, payment: PaymentInfo): Promise<OrderConfirmation>;
  
  // Get order status
  getOrderStatus(orderId: string): Promise<OrderStatus>;
  
  // Handle captcha/challenges
  handleChallenge(challenge: Challenge): Promise<ChallengeResponse>;
}
```

### 3.3 Browser Automation Layer

**Technology Stack:**
- **Puppeteer** or **Playwright** for browser automation
- **Headless Chrome/Firefox** for web navigation
- **Session management** for maintaining login state
- **Screenshot capture** for audit and debugging

**Key Features:**
- Cookie and session persistence
- Proxy support for IP rotation
- User agent rotation
- CAPTCHA detection and handling
- Screenshot capture at key steps
- Network request interception
- Error recovery and retry logic

---

## 4. Data Models

### 4.1 Order Request

```typescript
interface OrderRequest {
  id: string;
  soapNoteId: string;
  patientId: string;
  providerId: string;
  products: Product[];
  pharmacyPreference?: PharmacyProvider;
  shippingAddress: Address;
  paymentMethod: PaymentMethod;
  priority: 'standard' | 'urgent';
  requiresApproval: boolean;
  createdAt: Date;
  status: 'pending' | 'approved' | 'processing' | 'completed' | 'failed';
}

interface Product {
  name: string;
  dosage?: string;
  quantity: number;
  form?: string; // tablet, capsule, liquid, etc.
  strength?: string;
  manufacturer?: string;
  ndc?: string; // National Drug Code
  prescriptionRequired: boolean;
  prescriptionId?: string; // If prescription exists
}

interface PharmacyProvider {
  id: string;
  name: string; // 'CVS', 'Walgreens', 'Amazon Pharmacy'
  website: string;
  requiresPrescription: boolean;
  supportsAutomation: boolean;
  apiAvailable: boolean; // If they have an API
}
```

### 4.2 Order

```typescript
interface Order {
  id: string;
  orderRequestId: string;
  pharmacyOrderId: string; // Order ID from pharmacy
  pharmacy: PharmacyProvider;
  products: OrderedProduct[];
  totalAmount: number;
  currency: string;
  shippingAddress: Address;
  estimatedDelivery: Date;
  status: OrderStatus;
  trackingNumber?: string;
  confirmationNumber?: string;
  createdAt: Date;
  completedAt?: Date;
  errorDetails?: ErrorDetails;
  screenshots: Screenshot[]; // For audit trail
  agentActions: AgentAction[]; // Log of all agent actions
}

interface OrderStatus {
  current: 'pending' | 'processing' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'failed';
  history: StatusUpdate[];
}

interface AgentAction {
  timestamp: Date;
  action: string; // 'navigate', 'click', 'fill_form', 'submit', etc.
  element?: string; // CSS selector or element description
  value?: any;
  screenshot?: string;
  success: boolean;
  error?: string;
}
```

### 4.3 Pharmacy Credentials

```typescript
interface PharmacyCredentials {
  pharmacyId: string;
  username: string;
  password: string; // Encrypted
  twoFactorSecret?: string; // For 2FA
  sessionToken?: string; // Cached session
  expiresAt?: Date;
  lastUsed?: Date;
}
```

---

## 5. Ordering Workflow

### 5.1 Complete Ordering Flow

```mermaid
sequenceDiagram
    participant SOAP as SOAP Notes System
    participant OMS as Order Management Service
    participant ORCH as Order Orchestrator
    participant AGENT as Pharmacy Agent
    participant BROWSER as Browser Automation
    participant PHARMACY as Pharmacy Website
    participant NOTIFY as Notification Service
    
    SOAP->>OMS: SOAP Note Updated (Plan section)
    OMS->>OMS: Extract Products from Plan
    OMS->>OMS: Create Order Request
    OMS->>ORCH: Submit Order Request
    
    ORCH->>ORCH: Validate Order Request
    ORCH->>ORCH: Check if Approval Required
    alt Approval Required
        ORCH->>NOTIFY: Request Provider Approval
        NOTIFY->>ORCH: Approval Response
    end
    
    ORCH->>ORCH: Select Pharmacy Agent
    ORCH->>AGENT: Initialize Agent
    AGENT->>BROWSER: Launch Browser Session
    BROWSER->>PHARMACY: Navigate to Pharmacy Website
    
    AGENT->>BROWSER: Login to Pharmacy
    BROWSER->>PHARMACY: Submit Login Credentials
    PHARMACY-->>BROWSER: Login Success
    
    loop For Each Product
        AGENT->>BROWSER: Search for Product
        BROWSER->>PHARMACY: Search Request
        PHARMACY-->>BROWSER: Search Results
        BROWSER-->>AGENT: Product Found
        
        AGENT->>AGENT: Verify Product Match
        AGENT->>BROWSER: Add to Cart
        BROWSER->>PHARMACY: Add Product
        PHARMACY-->>BROWSER: Added to Cart
    end
    
    AGENT->>BROWSER: Proceed to Checkout
    BROWSER->>PHARMACY: Checkout Page
    PHARMACY-->>BROWSER: Checkout Form
    
    AGENT->>BROWSER: Fill Shipping Address
    AGENT->>BROWSER: Select Payment Method
    AGENT->>BROWSER: Review Order
    AGENT->>BROWSER: Submit Order
    BROWSER->>PHARMACY: Order Submission
    PHARMACY-->>BROWSER: Order Confirmation
    BROWSER-->>AGENT: Confirmation Details
    
    AGENT->>ORCH: Order Completed
    ORCH->>OMS: Update Order Status
    OMS->>SOAP: Link Order to SOAP Note
    OMS->>NOTIFY: Send Confirmation
    NOTIFY->>SOAP: Notify Provider
```

### 5.2 Error Handling Flow

```mermaid
flowchart TD
    START[Order Request] --> VALIDATE{Validate Order}
    VALIDATE -->|Invalid| REJECT[Reject Order]
    VALIDATE -->|Valid| SELECT[Select Pharmacy Agent]
    
    SELECT --> INIT[Initialize Agent]
    INIT --> LOGIN[Login to Pharmacy]
    
    LOGIN -->|Success| SEARCH[Search Products]
    LOGIN -->|Failed| RETRY_LOGIN{Retry Count < 3?}
    RETRY_LOGIN -->|Yes| LOGIN
    RETRY_LOGIN -->|No| ESCALATE_LOGIN[Escalate to Human]
    
    SEARCH -->|Product Found| ADD_CART[Add to Cart]
    SEARCH -->|Product Not Found| HANDLE_MISSING[Handle Missing Product]
    HANDLE_MISSING --> ALTERNATIVE{Find Alternative?}
    ALTERNATIVE -->|Yes| SEARCH
    ALTERNATIVE -->|No| ESCALATE_MISSING[Escalate to Provider]
    
    ADD_CART --> CHECKOUT[Proceed to Checkout]
    CHECKOUT --> FILL_FORM[Fill Checkout Form]
    FILL_FORM --> SUBMIT[Submit Order]
    
    SUBMIT -->|Success| CONFIRM[Order Confirmed]
    SUBMIT -->|CAPTCHA| HANDLE_CAPTCHA[Handle CAPTCHA]
    HANDLE_CAPTCHA --> CAPTCHA_SOLVE{Solve CAPTCHA}
    CAPTCHA_SOLVE -->|Success| SUBMIT
    CAPTCHA_SOLVE -->|Failed| ESCALATE_CAPTCHA[Escalate to Human]
    
    SUBMIT -->|Error| RETRY{Retry Count < 3?}
    RETRY -->|Yes| SUBMIT
    RETRY -->|No| ESCALATE_ERROR[Escalate to Human]
    
    CONFIRM --> COMPLETE[Order Complete]
    ESCALATE_LOGIN --> WAIT_HUMAN[Wait for Human Resolution]
    ESCALATE_MISSING --> WAIT_HUMAN
    ESCALATE_CAPTCHA --> WAIT_HUMAN
    ESCALATE_ERROR --> WAIT_HUMAN
    
    WAIT_HUMAN -->|Resolved| SELECT
    WAIT_HUMAN -->|Cancelled| REJECT
```

---

## 6. Pharmacy Agent Implementation

### 6.1 Generic Pharmacy Agent Base Class

```typescript
abstract class BasePharmacyAgent implements PharmacyAgent {
  protected browser: Browser;
  protected page: Page;
  protected credentials: PharmacyCredentials;
  protected config: PharmacyConfig;
  
  abstract getPharmacyName(): string;
  abstract getLoginUrl(): string;
  abstract getSearchSelector(): string;
  abstract getCartSelector(): string;
  abstract getCheckoutSelector(): string;
  
  async initialize(credentials: PharmacyCredentials): Promise<void> {
    this.credentials = credentials;
    this.browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    this.page = await this.browser.newPage();
    await this.setupPage();
  }
  
  async login(): Promise<boolean> {
    try {
      await this.page.goto(this.getLoginUrl());
      await this.page.type('#username', this.credentials.username);
      await this.page.type('#password', this.credentials.password);
      await this.page.click('#login-button');
      await this.page.waitForNavigation();
      
      // Check for 2FA
      if (await this.page.$('#two-factor-input')) {
        return await this.handleTwoFactor();
      }
      
      return await this.verifyLogin();
    } catch (error) {
      await this.captureScreenshot('login-error');
      throw new Error(`Login failed: ${error.message}`);
    }
  }
  
  async searchProduct(productName: string, dosage?: string): Promise<ProductSearchResult> {
    await this.page.goto(this.getSearchUrl());
    await this.page.type(this.getSearchSelector(), productName);
    await this.page.keyboard.press('Enter');
    await this.page.waitForSelector('.product-results');
    
    const results = await this.page.evaluate(() => {
      // Extract product information from search results
      return Array.from(document.querySelectorAll('.product-item')).map(item => ({
        name: item.querySelector('.product-name')?.textContent,
        price: item.querySelector('.product-price')?.textContent,
        availability: item.querySelector('.availability')?.textContent,
        link: item.querySelector('a')?.href
      }));
    });
    
    return this.matchProduct(results, productName, dosage);
  }
  
  async addToCart(product: Product, quantity: number): Promise<CartResult> {
    // Navigate to product page
    await this.page.goto(product.url);
    
    // Select quantity
    await this.page.select('#quantity', quantity.toString());
    
    // Add to cart
    await this.page.click('#add-to-cart');
    await this.page.waitForSelector('.cart-confirmation');
    
    return { success: true, cartItemId: await this.getCartItemId() };
  }
  
  async proceedToCheckout(cart: Cart): Promise<CheckoutResult> {
    await this.page.click(this.getCartSelector());
    await this.page.click('#checkout-button');
    await this.page.waitForSelector('#checkout-form');
    
    return { checkoutId: await this.getCheckoutId() };
  }
  
  async completeOrder(checkout: Checkout, payment: PaymentInfo): Promise<OrderConfirmation> {
    // Fill shipping address
    await this.fillShippingAddress(checkout.shippingAddress);
    
    // Fill payment information
    await this.fillPaymentInfo(payment);
    
    // Review order
    await this.page.click('#review-order');
    await this.page.waitForSelector('#order-summary');
    
    // Submit order
    await this.page.click('#place-order');
    await this.page.waitForSelector('.order-confirmation');
    
    const confirmation = await this.extractOrderConfirmation();
    await this.captureScreenshot('order-confirmation');
    
    return confirmation;
  }
  
  protected async captureScreenshot(name: string): Promise<string> {
    const timestamp = new Date().toISOString();
    const filename = `${this.getPharmacyName()}-${name}-${timestamp}.png`;
    await this.page.screenshot({ path: filename, fullPage: true });
    return filename;
  }
  
  protected async logAction(action: string, details: any): Promise<void> {
    // Log to audit system
    await this.auditLogger.log({
      agent: this.getPharmacyName(),
      action,
      details,
      timestamp: new Date()
    });
  }
}
```

### 6.2 CVS-Specific Agent Implementation

```typescript
class CVSAgent extends BasePharmacyAgent {
  getPharmacyName(): string {
    return 'CVS';
  }
  
  getLoginUrl(): string {
    return 'https://www.cvs.com/account/login';
  }
  
  getSearchSelector(): string {
    return '#search-input';
  }
  
  getCartSelector(): string {
    return '.cart-icon';
  }
  
  getCheckoutSelector(): string {
    return '#checkout-button';
  }
  
  async handleTwoFactor(): Promise<boolean> {
    // CVS-specific 2FA handling
    if (this.credentials.twoFactorSecret) {
      const code = this.generateTOTP(this.credentials.twoFactorSecret);
      await this.page.type('#two-factor-code', code);
      await this.page.click('#verify-button');
      await this.page.waitForNavigation();
      return await this.verifyLogin();
    }
    throw new Error('2FA required but no secret provided');
  }
  
  async fillShippingAddress(address: Address): Promise<void> {
    await this.page.type('#shipping-first-name', address.firstName);
    await this.page.type('#shipping-last-name', address.lastName);
    await this.page.type('#shipping-address', address.street);
    await this.page.type('#shipping-city', address.city);
    await this.page.select('#shipping-state', address.state);
    await this.page.type('#shipping-zip', address.zipCode);
  }
}
```

### 6.3 Walgreens-Specific Agent Implementation

```typescript
class WalgreensAgent extends BasePharmacyAgent {
  getPharmacyName(): string {
    return 'Walgreens';
  }
  
  getLoginUrl(): string {
    return 'https://www.walgreens.com/login';
  }
  
  getSearchSelector(): string {
    return '#search-input-field';
  }
  
  // Walgreens-specific implementations...
}
```

---

## 7. Integration with SOAP Notes System

### 7.1 SOAP Note Monitoring

```typescript
class SoapNoteMonitor {
  private soapNoteService: SOAPNoteService;
  private orderService: OrderManagementService;
  
  async monitorSoapNotes(): Promise<void> {
    // Poll for new/updated SOAP notes
    const notes = await this.soapNoteService.getRecentNotes({
      status: 'final',
      updatedSince: this.getLastCheckTime()
    });
    
    for (const note of notes) {
      await this.processSoapNote(note);
    }
  }
  
  async processSoapNote(note: SOAPNote): Promise<void> {
    // Extract products from plan section
    const products = this.extractProducts(note);
    
    if (products.length === 0) {
      return; // No products to order
    }
    
    // Check if order already exists for this note
    const existingOrder = await this.orderService.getOrderBySoapNoteId(note.id);
    if (existingOrder) {
      // Compare products and update if needed
      if (this.productsChanged(existingOrder.products, products)) {
        await this.updateOrder(existingOrder.id, products);
      }
      return;
    }
    
    // Create new order request
    const orderRequest = await this.createOrderRequest(note, products);
    
    // Submit to ordering engine
    await this.orderService.submitOrder(orderRequest);
  }
  
  private extractProducts(note: SOAPNote): Product[] {
    const products: Product[] = [];
    const plan = note.soap.plan;
    
    // Extract medications
    if (plan.treatmentPlan?.medications) {
      for (const med of plan.treatmentPlan.medications) {
        products.push({
          name: med.name,
          dosage: med.dosage,
          quantity: this.calculateQuantity(med),
          form: med.form,
          prescriptionRequired: true,
          prescriptionId: med.prescriptionId
        });
      }
    }
    
    // Extract supplements
    if (plan.treatmentPlan?.supplements) {
      for (const supplement of plan.treatmentPlan.supplements) {
        products.push({
          name: supplement.name,
          quantity: supplement.quantity || 1,
          prescriptionRequired: false
        });
      }
    }
    
    return products;
  }
}
```

### 7.2 Order Linking to SOAP Notes

```typescript
interface SOAPNoteOrderLink {
  soapNoteId: string;
  orderId: string;
  products: Product[];
  status: 'pending' | 'ordered' | 'shipped' | 'delivered';
  createdAt: Date;
  updatedAt: Date;
}

// Add to SOAP note plan section
{
  "plan": {
    "treatmentPlan": {
      "medications": [
        {
          "name": "Testosterone Cypionate",
          "dosage": "100mg",
          "frequency": "weekly",
          "orderStatus": {
            "orderId": "order-123",
            "status": "shipped",
            "trackingNumber": "1Z999AA10123456784",
            "estimatedDelivery": "2026-01-30"
          }
        }
      ]
    }
  }
}
```

---

## 8. Security and Compliance

### 8.1 Credential Management

**Secure Storage:**
- Encrypt all pharmacy credentials at rest
- Use key management service (AWS KMS, HashiCorp Vault)
- Rotate credentials regularly
- Never log credentials in plain text

**Access Control:**
- Role-based access to credential management
- Audit all credential access
- Require approval for credential changes
- Support for 2FA credentials

### 8.2 HIPAA Compliance

**PHI Handling:**
- Minimize PHI exposure in order process
- Only include necessary patient information
- Encrypt all PHI in transit and at rest
- Log all PHI access

**Audit Requirements:**
- Log all order actions
- Capture screenshots at key steps
- Record all agent decisions
- Maintain immutable audit trail

### 8.3 Error Handling and Human Oversight

**Escalation Triggers:**
- Login failures (after retries)
- Product not found
- CAPTCHA challenges
- Payment failures
- Unexpected website changes
- Order confirmation failures

**Human Approval Workflow:**
```typescript
interface ApprovalRequest {
  orderId: string;
  reason: string;
  screenshots: string[];
  agentActions: AgentAction[];
  requiresAction: 'review' | 'approve' | 'modify' | 'cancel';
  priority: 'low' | 'medium' | 'high' | 'urgent';
}
```

---

## 9. Monitoring and Observability

### 9.1 Metrics to Track

- Order success rate by pharmacy
- Average time to complete order
- Error rates by error type
- CAPTCHA challenge frequency
- Human intervention rate
- Cost per order
- Order accuracy rate

### 9.2 Logging

**Structured Logging:**
```typescript
interface OrderLog {
  orderId: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error';
  action: string;
  pharmacy: string;
  details: any;
  screenshots?: string[];
  error?: ErrorDetails;
}
```

### 9.3 Alerting

**Alert Conditions:**
- Order failure rate > 10%
- Multiple consecutive failures
- CAPTCHA rate > 20%
- Unusual order amounts
- Credential expiration
- System downtime

---

## 10. Implementation Phases

### Phase 1: Foundation (Weeks 1-4)
- Order Management Service
- Basic browser automation
- Single pharmacy agent (CVS or Walgreens)
- Manual approval workflow
- Basic error handling

### Phase 2: Multi-Pharmacy Support (Weeks 5-8)
- Additional pharmacy agents
- Pharmacy selection logic
- Improved error handling
- Enhanced logging

### Phase 3: Automation Enhancement (Weeks 9-12)
- CAPTCHA solving integration
- Advanced retry logic
- Product matching algorithms
- Cost optimization

### Phase 4: Advanced Features (Weeks 13-16)
- Predictive ordering
- Inventory management
- Multi-order optimization
- Advanced analytics

---

## 11. Technology Stack Recommendations

### Core Technologies
- **Language:** TypeScript/Node.js or Python
- **Browser Automation:** Puppeteer or Playwright
- **CAPTCHA Solving:** 2Captcha, AntiCaptcha, or custom solution
- **Database:** PostgreSQL for order data, Redis for sessions
- **Message Queue:** RabbitMQ or AWS SQS for async processing
- **Monitoring:** Prometheus + Grafana
- **Logging:** ELK Stack or CloudWatch

### Infrastructure
- **Containerization:** Docker + Kubernetes
- **Cloud Provider:** AWS, Azure, or GCP
- **Secrets Management:** AWS Secrets Manager or HashiCorp Vault
- **Proxy Service:** For IP rotation if needed

---

## 12. Example Use Cases

### Use Case 1: Standard Medication Order

1. Provider creates SOAP note with Testosterone Cypionate prescription
2. System extracts medication from plan section
3. Order Management Service creates order request
4. Order Orchestrator selects CVS agent
5. CVS agent logs in, searches for product, adds to cart
6. Agent proceeds to checkout, fills shipping address
7. Order is placed, confirmation received
8. Order status updated in SOAP note
9. Provider and patient notified

### Use Case 2: Order with Missing Product

1. System attempts to order product
2. Product not found in search results
3. Agent tries alternative search terms
4. Still not found - escalates to human
5. Human reviews and either:
   - Approves alternative product
   - Cancels order
   - Provides manual product link
6. Agent retries with human guidance

### Use Case 3: CAPTCHA Challenge

1. Agent attempts to place order
2. Pharmacy website presents CAPTCHA
3. Agent detects CAPTCHA
4. Screenshot captured and sent to CAPTCHA solving service
5. Solution received and entered
6. Order proceeds

---

This architecture provides a comprehensive solution for agentic product ordering while maintaining security, compliance, and reliability.
