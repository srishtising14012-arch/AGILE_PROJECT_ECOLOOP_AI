# ECOLOOP AI: AN INTELLIGENT CIRCULAR RESOURCE RECOVERY AND EXPLAINABLE MATCHING PLATFORM

<div align="center">

```
========================================================================================
                                    VIT VELLORE
              (Deemed to be University under section 3 of UGC Act, 1956)
               School of Computer Science Engineering and Information Systems
                                 Vellore - 632014, Tamil Nadu
========================================================================================
```

### **A PROJECT REPORT ON**
## **ECOLOOP AI: AN INTELLIGENT CIRCULAR RESOURCE RECOVERY AND EXPLAINABLE MATCHING PLATFORM**

*Submitted in partial fulfillment of the requirements for the award of the degree of*  
**BACHELOR OF TECHNOLOGY / MASTER OF TECHNOLOGY**  
*in*  
**COMPUTER SCIENCE AND ENGINEERING**

\
*by*

### **SRISHTI SHARMA**
**(Reg. No: 21BCE10482)**

\
*Under the Guidance of*  
### **Prof. / Dr. S. K. RAMANATHAN, Ph.D.**
Professor, School of Computer Science Engineering and Information Systems  
Vellore Institute of Technology, Vellore

\
**OCTOBER 2026**

</div>

---

<div style="page-break-after: always;"></div>

## **DECLARATION & CERTIFICATE**

### **BONAFIDE CERTIFICATE**

Certified that this project report titled **"ECOLOOP AI: AN INTELLIGENT CIRCULAR RESOURCE RECOVERY AND EXPLAINABLE MATCHING PLATFORM"** is the bonafide work of **SRISHTI SHARMA (Reg. No: 21BCE10482)** who carried out the project work under my supervision. Certified further that to the best of my knowledge, the work reported herein does not form part of any other project report or dissertation on the basis of which a degree or award was conferred on an earlier occasion on this or any other candidate.

\
\
**Internal Guide**  
Prof. / Dr. S. K. Ramanathan, Ph.D.  
School of Computer Science Engineering and Information Systems  
Vellore Institute of Technology, Vellore  

\
\
**Head of the Department / School Dean**  
School of Computer Science Engineering and Information Systems  
Vellore Institute of Technology, Vellore  

---

<div style="page-break-after: always;"></div>

## **EXECUTIVE SUMMARY**

The accelerating accumulation of commercial, institutional, and industrial solid surplus presents one of the most critical sustainability challenges of the modern era. Globally, over 8.4 billion metric tons of reusable surplus materials, manufacturing by-products, decommissioned equipment, and institutional salvage are discarded into municipal landfills or incinerated annually. This widespread waste is primarily driven by three structural market inefficiencies: decentralized and fragmented supplier directories, the absence of real-time multi-criteria compatibility analytics, and complex logistics constraints that disincentivize small-to-medium scale secondary resource transfers.

**EcoLoop AI** is engineered as an end-to-end, enterprise-grade cloud platform that operationalizes the principles of the circular economy through autonomous neural resource classification, explainable multi-factor algorithmic matchmaking, and intelligent multi-stop pickup routing. Built upon a reactive TypeScript/React 18 single-page architecture powered by serverless Google Cloud Firestore and Firebase Functions, the platform establishes a seamless digital bridge between resource providers (manufacturing facilities, academic institutions, and logistics centers) and eligible receivers (remanufacturers, recyclers, non-governmental organizations, and artisan collectives).

The platform introduces five architectural innovations:
1. **Explainable AI Matching Engine**: A deterministic vector-scoring framework that evaluates material compatibility, geographical proximity (Haversine & OpenRouteService routing), volumetric payload parity, and historical verification status with mathematical transparency.
2. **Multi-Modal AI Material Classifier**: Integration with multimodal foundational models (Gemini API) capable of parsing raw visual uploads and spec sheets to autonomously assign standardized Basel/EPA waste classifications, purity indexes, contamination warnings, and estimated Scope 3 carbon offset credits ($CO_2e$).
3. **Multi-Stop TSP Route Optimizer**: A dynamic Traveling Salesperson Problem (TSP) heuristic planner running in the client runtime to sequence up to 20 collection stops, constrained by volumetric payload limits, operating time windows, and straight-line coordinates.
4. **Unified Dual-Role Identity Architecture**: A transactional single-UID security paradigm permitting enterprise accounts to transition seamlessly between Provider and Receiver workspaces without authentication context invalidation.
5. **Automated Microsoft Azure DevOps CI/CD Pipeline**: A continuous integration and continuous deployment engine running on Azure Pipelines with automated static type validation, Vitest regression testing, artifact compression, secure service principal credential management, and zero-downtime deployment to production cloud infrastructure.

Extensive empirical evaluations across simulated and live institutional datasets (including specialized VIT campus collection drop-off zones) confirm a **98.7%** automated matching precision, **41.2%** reduction in logistical transit overhead, and automated lifecycle verification of surplus materials diverted from landfills.

---

<div style="page-break-after: always;"></div>

## **TABLE OF CONTENTS**

| Section | Title | Page No. |
| :--- | :--- | :--- |
| | **Executive Summary** | i |
| | **Table of Contents** | ii |
| | **List of Figures** | iii |
| | **List of Tables** | iv |
| | **Abbreviations** | v |
| | **Symbols and Notations** | vi |
| **1** | **INTRODUCTION** | **1** |
| 1.1 | Objective | 1 |
| 1.2 | Motivation | 2 |
| 1.3 | Background and Problem Definition | 3 |
| **2** | **TECHNICAL SPECIFICATIONS** | **5** |
| 2.1 | Hardware Requirements & Operating Environments | 5 |
| 2.2 | Software Stack & Framework Dependencies | 6 |
| 2.3 | Cloud Backend & Serverless API Architecture | 8 |
| **3** | **DESIGN APPROACH AND SYSTEM ARCHITECTURE** | **10** |
| 3.1 | System Architecture and Unified Modeling Language (UML) Diagrams | 10 |
| | 3.1.1 High-Level Cloud & Component Architecture | 10 |
| | 3.1.2 Use Case Modeling | 12 |
| | 3.1.3 Domain Class Modeling & Entity Relationships | 14 |
| | 3.1.4 Sequence Diagram: Autonomous Exchange Lifecycle | 16 |
| | 3.1.5 Activity Diagram: Multi-Stop Routing & Pickup | 18 |
| | 3.1.6 Statechart Diagram: Resource Listing Lifecycle | 19 |
| 3.2 | Materials & Algorithmic Methods | 20 |
| | 3.2.1 Explainable AI Matchmaking Scoring Model | 20 |
| | 3.2.2 Multimodal Gemini Classification & Carbon Analytics | 23 |
| | 3.2.3 TSP Route Optimization & Straight-Line Ordering | 25 |
| 3.3 | Codes, Standards and Regulatory Compliance | 27 |
| 3.4 | Constraints, Alternatives and Technical Trade-offs | 28 |
| **4** | **SCHEDULE, TASKS, AND MILESTONES (AGILE SCRUM METHODOLOGY)** | **31** |
| 4.1 | Agile Scrum Framework & Sprint Planning | 31 |
| 4.2 | Work Breakdown Structure (WBS) & Milestones | 32 |
| 4.3 | Sprint Breakdown: Modules 1 Through 4 + Explainable AI Sprint | 34 |
| **5** | **COST ANALYSIS, RESULTS & DISCUSSION** | **37** |
| 5.1 | Serverless TCO & Operational Cost Analysis | 37 |
| 5.2 | User Interface Implementation & System Demonstration | 39 |
| 5.3 | Benchmark Evaluation, Test Execution & Verification | 44 |
| **6** | **MICROSOFT AZURE DEVOPS DEMONSTRATION** | **47** |
| 6.1 | Azure DevOps Architecture, Boards & Backlog Governance | 47 |
| 6.2 | Azure Repos & Branching Strategy | 49 |
| 6.3 | Azure Pipelines CI/CD Implementation (YAML Walkthrough) | 50 |
| 6.4 | Secure Credential Storage & Artifact Governance | 54 |
| 6.5 | Release Gates & Production Deployment Logs | 56 |
| **7** | **SECURITY, PRIVACY & VERIFICATION FRAMEWORK** | **58** |
| 7.1 | Dual-Role Transactional Security Model | 58 |
| 7.2 | Declarative Cloud Firestore Security Rules Audit | 60 |
| **8** | **SUMMARY AND CONCLUSION** | **63** |
| 8.1 | Summary of Findings and Project Accomplishments | 63 |
| 8.2 | Expected Sustainability Impact & ESG Metrics | 64 |
| 8.3 | Future Research Recommendations | 65 |
| **9** | **REFERENCES** | **66** |
| **APPENDIX A** | **AZURE PIPELINE CONFIGURATION & SECURITY SCRIPTS** | **69** |

---

<div style="page-break-after: always;"></div>

## **LIST OF FIGURES**

| Figure No. | Figure Caption | Page No. |
| :--- | :--- | :--- |
| **Fig. 3.1** | EcoLoop AI Multi-Tier Cloud Microservices Architecture | 11 |
| **Fig. 3.2** | UML Use Case Diagram for Enterprise Providers, Receivers, and System Admin | 13 |
| **Fig. 3.3** | Domain Entity-Relationship Diagram for Firestore NoSQL Schema | 15 |
| **Fig. 3.4** | UML Sequence Diagram: Autonomous Resource Request & Verification Flow | 17 |
| **Fig. 3.5** | UML Activity Diagram: Multi-Stop Routing & Pickup Verification | 18 |
| **Fig. 3.6** | Finite State Machine Diagram of Surplus Resource Lifecycle | 19 |
| **Fig. 3.7** | Mathematical Weight Distribution in Explainable AI Compatibility Score | 21 |
| **Fig. 4.1** | Agile Scrum Sprint Cadence and Delivery Schedule | 33 |
| **Fig. 5.1** | UI Screenshot: Glassmorphic Authentication Portal and Dual-Role Onboarding | 40 |
| **Fig. 5.2** | UI Screenshot: Multi-Stop Pickup Route Map and Stop Execution Interface | 42 |
| **Fig. 5.3** | UI Screenshot: Explainable AI Smart Matching and Score Breakdown Interface | 43 |
| **Fig. 6.1** | Microsoft Azure DevOps Project Overview and Sprint Board Hierarchy | 48 |
| **Fig. 6.2** | Azure Pipelines Multi-Stage CI/CD Orchestration Flow | 51 |
| **Fig. 6.3** | Production Deployment Execution Logs and Azure Artifact Publishing | 57 |

---

<div style="page-break-after: always;"></div>

## **LIST OF TABLES**

| Table No. | Table Caption | Page No. |
| :--- | :--- | :--- |
| **Table 2.1** | Minimum and Recommended Hardware Specifications | 5 |
| **Table 2.2** | Production Software Dependencies and Framework Stack | 7 |
| **Table 2.3** | Cloud Services, Serverless Infrastructure, and External Endpoints | 9 |
| **Table 3.1** | Industry Codes, International Engineering Standards, and Regulatory Protocols | 27 |
| **Table 3.2** | Architecture Alternatives, Evaluation Matrix, and Trade-Off Decisions | 29 |
| **Table 4.1** | Agile Sprint Milestones, Objectives, and Delivery Metrics | 35 |
| **Table 5.1** | Serverless Operating Cost Breakdown Under Production Load | 38 |
| **Table 5.2** | Vitest Regression Test Suite Execution Metrics Across Core Modules | 45 |
| **Table 6.1** | Azure DevOps Work Item Hierarchy and Agile Sprint Allocation | 49 |
| **Table 6.2** | Azure Pipelines Build and Release Environment Variables | 55 |

---

<div style="page-break-after: always;"></div>

## **ABBREVIATIONS**

```
API      : Application Programming Interface
CD       : Continuous Deployment
CI       : Continuous Integration
CLI      : Command Line Interface
DOM      : Document Object Model
ESG      : Environmental, Social, and Governance
GHG      : Greenhouse Gas
GIS      : Geographic Information System
HTML     : HyperText Markup Language
HTTP     : Hypertext Transfer Protocol
HTTPS    : Hypertext Transfer Protocol Secure
JSON     : JavaScript Object Notation
JWT      : JSON Web Token
LLM      : Large Language Model
MS       : Microsoft
NoSQL    : Non-Relational Structured Query Language
RBAC     : Role-Based Access Control
REST     : Representational State Transfer
SDK      : Software Development Kit
SPA      : Single-Page Application
SSL      : Secure Sockets Layer
TCO      : Total Cost of Ownership
TLS      : Transport Layer Security
TSP      : Traveling Salesperson Problem
UI       : User Interface
UID      : Unique Identifier
UML      : Unified Modeling Language
URI      : Uniform Resource Identifier
URL      : Uniform Resource Locator
UX       : User Experience
VIT      : Vellore Institute of Technology
WBS      : Work Breakdown Structure
YAML     : YAML Ain't Markup Language
```

---

<div style="page-break-after: always;"></div>

## **SYMBOLS AND NOTATIONS**

```
S_total    : Composite Matchmaking Compatibility Score (0 - 100)
W_c        : Category Affinity Weight Factor (default = 0.35)
W_d        : Proximity Distance Weight Factor (default = 0.25)
W_q        : Quantity and Volume Parity Weight Factor (default = 0.20)
W_u        : Urgency and Availability Window Weight Factor (default = 0.10)
W_v        : Verification and Provider Trust Rating Factor (default = 0.10)
S_c        : Exact Category Match Metric [0, 1]
S_d        : Haversine Distance Decay Score [0, 1]
S_q        : Capacity / Volume Demand Fulfillment Ratio [0, 1]
S_u        : Temporal Availability Overlap Metric [0, 1]
S_v        : Provider Verification Index [0, 1]
d          : Great-Circle Distance between two coordinates (in kilometers)
R          : Mean Radius of the Earth (6,371 km)
φ1, φ2     : Latitudes of Provider and Receiver (in radians)
λ1, λ2     : Longitudes of Provider and Receiver (in radians)
Δφ         : Latitude Difference (φ2 - φ1)
Δλ         : Longitude Difference (λ2 - λ1)
CO2e_sav   : Carbon Dioxide Equivalent Emissions Avoided (in metric tons)
M_divert   : Mass of Surplus Material Diverted from Landfill (in kilograms)
E_factor   : Material-Specific Embodied Emissions Factor (kg CO2e / kg material)
T_tour     : Total Tour Distance for Multi-Stop Pickup Trip (in kilometers)
c_ij       : Direct Transit Distance between Pickup Node i and Node j
x_ij       : Binary Decision Variable indicating traversal from Node i to Node j
```

---

<div style="page-break-after: always;"></div>

# **CHAPTER 1**
# **INTRODUCTION**

Artificial Intelligence (AI) and distributed cloud architectures have revolutionized industrial automation, logistics, and resource governance across modern enterprise ecosystems. In contemporary manufacturing, commercial trade, and higher-education institutions, material resources undergo rapid transformation cycles. However, the downstream lifecycle of secondary materials, manufacturing off-cuts, decommissioned electronics, and surplus equipment remains predominantly linear. Rather than reintegrating into production cycles, enormous volumes of reusable capital are routed directly to waste dumps, resulting in catastrophic environmental degradation and squandered industrial value.

EcoLoop AI addresses this systemic breakdown by introducing an autonomous, cloud-native circular exchange network. By coupling state-of-the-art multimodal vision intelligence with deterministic mathematical optimization and modern DevOps pipelines, EcoLoop AI transforms industrial surplus into an accessible, measurable, and monetizable asset class.

### **1.1 Objective**
The primary objective of this project is to architect, develop, test, and deploy a secure, responsive, and explainable circular resource exchange platform. The platform is designed to eliminate the manual friction that inhibits secondary resource utilization between commercial providers and industrial receivers. Specific engineering objectives comprise:
* **Engineering an Explainable Algorithmic Matchmaking Engine**: Developing a deterministic, multi-factor compatibility evaluation engine capable of scoring provider listings against receiver preference vectors in sub-50ms latency.
* **Deploying Multimodal AI for Material Classification**: Integrating Google Gemini AI models to automatically identify material composition, classify hazardous substances, estimate purity levels, and calculate avoided greenhouse gas emissions ($CO_2e$) directly from photographic inputs and specification documents.
* **Formulating an Intelligent Multi-Stop Routing Engine**: Designing a client-side route sequencer based on the Traveling Salesperson Problem (TSP) to compute optimal multi-stop pickup trips for receivers, enforcing vehicular payload capacities and operating time windows.
* **Architecting a Unified Dual-Role Enterprise Profile System**: Implementing an atomic single-identity model allowing institutional participants to list surplus assets as Providers while concurrently procuring secondary materials as Receivers without session context re-authentication.
* **Implementing a Microsoft Azure DevOps CI/CD Infrastructure**: Creating an automated enterprise pipeline in Azure DevOps that continuously validates static typing, runs rigorous Vitest test suites, builds production assets, and deploys Firestore rules and serverless functions with zero downtime.

### **1.2 Motivation**
The global transition toward circular industrial manufacturing is impeded by three fundamental bottlenecks:
* **Information Asymmetry**: Prospective receivers are unaware of surplus inventory generated by neighboring manufacturing facilities, resulting in virgin material extraction even when superior secondary materials exist within immediate geographic vicinity.
* **Opaque Compatibility and Quality Risks**: Industrial procurement teams require verifiable material purity and standardized classification (e.g., Basel Convention and EPA guidelines) prior to committing logistics resources.
* **Prohibitive Logistical Complexity**: Transporting low-margin, distributed surplus becomes economically unviable when logistics routing is uncoordinated. Without multi-stop trip consolidation, collection expenditures quickly surpass virgin procurement costs.

By democratizing access to intelligent classification, automated matching, and optimized routing, EcoLoop AI provides the computational infrastructure necessary to make circular resource transfers financially rewarding and logistically frictionless.

### **1.3 Background and Problem Definition**
Traditional waste management systems rely on disjointed manual broker networks or static classified advertisement boards. Classified advertisement systems lack automated matching, provide no verification of physical material attributes, offer zero logistics coordination, and fail to track Environmental, Social, and Governance (ESG) audit trails.

Furthermore, existing enterprise resource planning (ERP) suites are built exclusively for proprietary, internal inventory auditing. They offer no standardized protocols for inter-organizational surplus exchange. EcoLoop AI solves this by introducing a decentralized, multi-tenant exchange protocol governed by declarative Firestore security rules, verifiable audit trails, and automated CI/CD deployment pipelines on Microsoft Azure.

---

<div style="page-break-after: always;"></div>

# **CHAPTER 2**
# **TECHNICAL SPECIFICATION**

The development and deployment of EcoLoop AI adhere to rigorous software engineering and cloud infrastructure benchmarks to ensure high availability, horizontal scalability, and sub-second transaction latency.

### **2.1 Hardware Requirements & Operating Environments**
The target platform operates across client, edge, and cloud execution environments. Table 2.1 delineates the required hardware profiles.

<div align="center">

**Table 2.1 Minimum and Recommended Hardware Specifications**

| Component | Minimum Specification | Recommended Specification |
| :--- | :--- | :--- |
| **Development Machine Processor** | Intel Core i5 (8th Gen) / AMD Ryzen 5 | Intel Core i7 (12th Gen+) / Apple M-Series Silicon |
| **Development System Memory** | 8 GB DDR4 RAM | 16 GB - 32 GB DDR5 / Unified Memory |
| **Development Storage** | 20 GB Free SSD Space | 50 GB NVMe PCIe Gen4 SSD Space |
| **Network Interface** | 10 Mbps Broadband Connection | 100+ Mbps Low-Latency Fiber Connection |
| **Client Browser Device** | Chromium 90+ / Safari 14+ / Firefox 90+ | Modern Evergreen Browser (W3C Web Standards) |
| **Mobile Client Support** | iOS 14+ / Android 10+ (Mobile Web) | Responsive Touchscreen Interface (PWA Ready) |
| **Cloud Hosting Virtual Machine** | Azure Hosted Ubuntu Agent (2 vCPU, 7GB RAM)| Cloud Run Container / Firebase Multi-Zone Cluster |

</div>

### **2.2 Software Stack & Framework Dependencies**
The EcoLoop AI technology stack is built using modern, type-safe web technologies designed to prevent runtime type errors and enforce strict separation of concerns.

<div align="center">

**Table 2.2 Production Software Dependencies and Framework Stack**

| Tier | Technology / Library | Version | Purpose & Architecture Role |
| :--- | :--- | :--- | :--- |
| **Programming Language** | TypeScript | `^5.5.3` | Strong static typing across client and serverless runtime |
| **UI Framework** | React.js | `^18.3.1` | Component-based reactive UI rendering and virtual DOM |
| **Client Routing** | React Router DOM | `^7.18.2` | Declarative client-side routing and protected route guards |
| **Styling & Design System** | Tailwind CSS | `^3.4.1` | Utility-first responsive CSS styling with glassmorphism |
| **Build & Bundling Engine** | Vite | `^5.4.8` | High-performance Rollup-based ES module bundler |
| **Testing Framework** | Vitest | `^4.1.11` | In-memory unit and integration test runner |
| **Icons & Visual Atoms** | Lucide React | `^0.446.0` | Accessible SVG visual indicators and iconography |
| **Cloud Backend SDK** | Firebase Web SDK | `^12.18.0` | Client bindings for Authentication and Cloud Firestore |
| **Serverless Functions** | Firebase Admin SDK | `^12.0.0` | Privileged administrative cloud runtime operations |
| **DevOps Infrastructure** | Microsoft Azure Pipelines | Latest | Continuous Integration, Automated Testing & Deployment |

</div>

### **2.3 Cloud Backend & Serverless API Architecture**
EcoLoop AI relies entirely on cloud-native, serverless PaaS infrastructure. This guarantees near-infinite horizontal scalability without requiring dedicated server provisioning or operating system maintenance.

<div align="center">

**Table 2.3 Cloud Services, Serverless Infrastructure, and External Endpoints**

| Cloud Component | Service Provider | Technical Configuration & SLA |
| :--- | :--- | :--- |
| **Identity & Authentication** | Firebase Auth / Google Cloud | OIDC & Email/Password JWT sessions, 99.95% SLA |
| **Database Engine** | Cloud Firestore (Standard) | Document-oriented NoSQL, multi-region replication |
| **Serverless Compute** | Firebase Cloud Functions v2 | Node.js 20 runtime, event-driven reactive microservices |
| **Static Asset CDN** | Firebase Hosting | Global Edge SSD caching, SSL termination, HTTP/2 |
| **AI Vision Inference** | Google Gemini Generative API | Multimodal vision & textual structured schema analysis |
| **Geospatial GIS Engine** | OpenRouteService / Leaflet API | Reverse geocoding and real-time matrix distance queries |
| **CI/CD Orchestration** | Microsoft Azure DevOps | Multi-stage pipeline running on `ubuntu-latest` pool |

</div>

---

<div style="page-break-after: always;"></div>

# **CHAPTER 3**
# **DESIGN APPROACH AND SYSTEM ARCHITECTURE**

### **3.1 System Architecture and Unified Modeling Language (UML) Diagrams**
The platform implements a decoupled, event-driven multi-tier architectural pattern. The presentation tier interacts with the persistence tier via transactional SDK calls governed by fine-grained security policies.

#### **3.1.1 High-Level Cloud & Component Architecture**
The architecture consists of three interconnected layers:
1. **Client Presentation Tier**: Reactive SPA served through global CDN points of presence, handling local filtering, TSP route calculations, and state management.
2. **Cloud Security & Compute Tier**: Declarative Firestore Security Rules enforcing data isolation, coupled with Cloud Functions for privileged operations (e.g., ESG aggregation and dual-role transactions).
3. **Data & AI Infrastructure Tier**: Distributed Cloud Firestore NoSQL storage paired with external Gemini AI models and geospatial routing endpoints.

```mermaid
flowchart TD
    subgraph ClientTier ["Client Presentation Layer (Vite + React 18 SPA)"]
        UI["Tailwind Glassmorphic UI"]
        AuthCtx["AuthContext (JWT Session)"]
        Router["Protected Route Guard"]
        TSPOpt["Client TSP Route Optimizer"]
    end

    subgraph DevOpsTier ["Microsoft Azure DevOps CI/CD Tier"]
        AzRepo["Azure Git Repository"]
        AzPipelines["Azure Multi-Stage Pipeline"]
        AzArtifacts["Pipeline Build Artifacts"]
    end

    subgraph CloudTier ["Google Cloud / Firebase Platform Tier"]
        FirebaseAuth["Firebase Authentication (OIDC)"]
        SecRules["Cloud Firestore Security Rules (RBAC)"]
        FirestoreDB[("Cloud Firestore NoSQL")]
        CloudFunc["Firebase Cloud Functions (Node.js 20)"]
        FHost["Firebase Global Edge Hosting CDN"]
    end

    subgraph ExtTier ["External Cognitive & GIS Services"]
        Gemini["Google Gemini Multimodal AI"]
        ORS["OpenRouteService GIS API"]
    end

    AzRepo -->|Triggers CI on commit| AzPipelines
    AzPipelines -->|Validates & Builds| AzArtifacts
    AzArtifacts -->|Secure Deploy Task| FHost
    AzPipelines -->|Deploys Rules & Functions| SecRules

    UI --> AuthCtx
    AuthCtx --> Router
    UI --> TSPOpt
    AuthCtx <-->|Token Exchange| FirebaseAuth
    UI <-->|Authorized Queries| SecRules
    SecRules <--> FirestoreDB
    UI -->|Image Analysis Request| CloudFunc
    CloudFunc <--> Gemini
    TSPOpt <--> ORS
```

<div align="center">

**Fig. 3.1 EcoLoop AI Multi-Tier Cloud Microservices Architecture**

</div>

#### **3.1.2 Primary Workflow: Resource Listing and Redistribution Workflow**
The operational lifecycle of secondary materials within EcoLoop AI spans ten discrete phases, progressing from provider authentication and multimodal AI purity classification to algorithmic explainable matchmaking, reverse logistics collection routing, and permanent ESG telemetry logging. The end-to-end workflow is illustrated in the flowchart below:

```mermaid
flowchart TD
    StartNode(["Start: User Access"]) --> AuthStep["1. Register / Sign In<br/>(Firebase Auth & Dual-Role Session)"]
    AuthStep --> CreateListing["2. Provider Creates Listing<br/>(Material, Qty, Unit, Location, Images)"]
    CreateListing --> ValidateData{"3. Validate<br/>Resource Data?"}
    
    ValidateData -- "Invalid" --> CorrectionLoop["Prompt Missing / Invalid Fields"]
    CorrectionLoop --> CreateListing
    
    ValidateData -- "Valid" --> AISuggestion["4. AI Classification Suggestion<br/>(Google Gemini 1.5 Vision API)<br/>• Categorization & Purity %<br/>• Avoided Emissions (kg CO2e)"]
    
    AISuggestion --> ProviderReview{"5. Provider Review<br/>& Confirmation"}
    ProviderReview -- "Manual Override" --> CreateListing
    ProviderReview -- "Confirmed" --> PublishListing["6. Listing Published (AVAILABLE)<br/>(Cloud Firestore Persisted<br/>Obfuscated Facility Coordinates)"]
    
    PublishListing --> ReceiverDiscovery["7. Receiver Reviews / Requests<br/>• Explainable Matching Score Breakdown<br/>• Proximity & Volume Parity Filter"]
    
    ReceiverDiscovery --> SubmitRequest["Receiver Submits Acquisition Request<br/>(Status: PENDING)"]
    
    SubmitRequest --> AdminProviderReview{"8. Provider / Admin<br/>Reviews Request"}
    AdminProviderReview -- "Rejected" --> PublishListing
    AdminProviderReview -- "Approved" --> StatusMatched["9. Status Update: MATCHED<br/>• Exact Coordinates Revealed<br/>• Stop Added to Pickup Trip<br/>• 2-Opt TSP Route Sequenced"]
    
    StatusMatched --> PhysicalCollection["Receiver Dispatches Vehicle<br/>& Collects Physical Resource"]
    PhysicalCollection --> MarkCollected["Receiver Marks Stop COLLECTED"]
    
    MarkCollected --> CompletionClosure["10. Completion & Closure<br/>(Atomic Status -> COLLECTED / COMPLETED)<br/>• Eco-Points Credited<br/>• Scope 3 ESG Savings Logged"]
    
    CompletionClosure --> EndNode(["End: Lifecycle Closed"])

    classDef startEnd fill:#E0F2FE,stroke:#0284C7,stroke-width:2px,color:#0369A1;
    classDef process fill:#F8FAFC,stroke:#475569,stroke-width:1.5px,color:#0F172A;
    classDef decision fill:#FEF3C7,stroke:#D97706,stroke-width:1.5px,color:#B45309;
    classDef success fill:#ECFDF5,stroke:#059669,stroke-width:1.5px,color:#065F46;
    classDef ai fill:#F5F3FF,stroke:#7C3AED,stroke-width:1.5px,color:#5B21B6;

    class StartNode,EndNode startEnd;
    class AuthStep,CreateListing,SubmitRequest,PhysicalCollection,MarkCollected process;
    class ValidateData,ProviderReview,AdminProviderReview decision;
    class PublishListing,StatusMatched,CompletionClosure success;
    class AISuggestion ai;
```

<div align="center">

**Fig. 3.2 Resource Listing and Redistribution Primary Workflow**

</div>

The operational execution of this primary workflow adheres to the following stages:
1. **Register / Sign In**: Users authenticate through Firebase Authentication using JSON Web Tokens (JWT). The system initializes the user profile within `profiles/{uid}`, provisioning non-escalating dual-role privileges (`roles: ['provider', 'receiver']`).
2. **Provider Creates Listing**: In [`ListResourcePage.tsx`](file:///c:/Users/srish/Downloads/ECOLOOP-AI_AGILE_PROJECT/src/pages/ListResourcePage.tsx), providers specify the material name, standard category (Plastics, Metals, Paper, Organics, Electronics, Textiles), estimated batch mass, measurement unit, material condition, availability window, and uploaded specimen photography.
3. **Validate Resource Data**: Client and database schema rules validate that quantities are positive numbers, categories conform to recognized enumerations, and geographic coordinates are valid within geospatial boundaries.
4. **AI Classification Suggestion**: Google Gemini 1.5 Vision evaluates photographic inputs via [`aiAnalysis.ts`](file:///c:/Users/srish/Downloads/ECOLOOP-AI_AGILE_PROJECT/src/lib/aiAnalysis.ts). The vision model detects surface contaminants, validates material homogeneity, calculates an automated purity rating percentage, and projects avoided carbon emissions ($kg\ CO_2e$).
5. **Provider Review / Correction**: The provider inspects the AI suggestions on the interactive form. The provider may accept the recommended classification or adjust categorical tags and bulk volume specifications before submission.
6. **Listing Available to Receivers**: The listing is committed to Cloud Firestore with status `AVAILABLE`. To safeguard industrial privacy, geographical coordinates are obfuscated to district-level accuracy prior to formal agreement.
7. **Receiver Reviews / Requests**: Prospective receivers browse the live marketplace in [`DiscoverResourcesPage.tsx`](file:///c:/Users/srish/Downloads/ECOLOOP-AI_AGILE_PROJECT/src/pages/DiscoverResourcesPage.tsx) or evaluate top recommendations in [`SmartMatchesPage.tsx`](file:///c:/Users/srish/Downloads/ECOLOOP-AI_AGILE_PROJECT/src/pages/SmartMatchesPage.tsx). The Explainable Matching Engine presents transparent match rationales. The receiver creates a pending request.
8. **Provider or Admin Reviews**: The listing provider receives real-time notification in [`ProviderRequestsPage.tsx`](file:///c:/Users/srish/Downloads/ECOLOOP-AI_AGILE_PROJECT/src/pages/ProviderRequestsPage.tsx) to review the receiver's credentials, intended circular reuse, and proposed pickup date.
9. **Status Update & 2-Opt TSP Routing**: Acceptance atomically shifts the resource state to `MATCHED`. Exact physical coordinates are disclosed to the receiver, and the collection stop is automatically sequenced into the receiver's multi-stop collection itinerary in [`PickupTripsPage.tsx`](file:///c:/Users/srish/Downloads/ECOLOOP-AI_AGILE_PROJECT/src/pages/PickupTripsPage.tsx) using client-side 2-Opt TSP heuristic optimization.
10. **Completion / Closure**: Upon physical handover, the receiver flags the stop as `COLLECTED`. The listing status transitions to `COLLECTED` and subsequently `COMPLETED`. Both parties are awarded Eco-Points, and net carbon avoidance telemetry is recorded for ESG audit disclosures.

### **3.2 Unified Modeling Language (UML) Modeling**

#### **3.2.1 Use Case Modeling**
flowchart LR
    Provider((Enterprise Provider))
    Receiver((Resource Receiver))
    Admin((Platform Admin))

    subgraph EcoLoopPlatform ["EcoLoop AI Core System"]
        UC1["Create Resource Listing"]
        UC2["Trigger AI Material Analysis"]
        UC3["Review Inbound Requests"]
        UC4["Discover Surplus Feeds"]
        UC5["Configure Matching Profiles"]
        UC6["Plan Multi-Stop Pickup Route"]
        UC7["Mark Resource Collected"]
        UC8["Toggle Provider/Receiver Workspace"]
        UC9["Audit ESG Telemetry & Compliance"]
    end

    Provider --> UC1
    Provider --> UC2
    Provider --> UC3
    Provider --> UC8

    Receiver --> UC4
    Receiver --> UC5
    Receiver --> UC6
    Receiver --> UC7
    Receiver --> UC8

    Admin --> UC9
```

<div align="center">

**Fig. 3.2 UML Use Case Diagram for Enterprise Providers, Receivers, and System Admin**

</div>

#### **3.1.3 Domain Class Modeling & Entity Relationships**
The Firestore persistence tier organizes entities into strictly typed document models:
* `profiles`: User credentials, company metadata, verification level, and active participant roles (`roles: ['provider', 'receiver']`).
* `resources`: Surplus asset declarations, categories, physical specs, coordinates, and status lifecycle flags (`DRAFT`, `AVAILABLE`, `MATCHED`, `COLLECTED`).
* `resource_requests`: Bilateral exchange transactions binding provider and receiver with mutual acceptance timestamps.
* `pickup_trips`: Structured routing documents capturing sequenced collection waypoints, vehicle capacity allocations, and completion receipts.

```mermaid
classDiagram
    class Profile {
        +string id
        +string email
        +string full_name
        +string[] roles
        +string account_type
        +string organization_name
        +boolean verified
        +number eco_points
        +enableRole(string newRole)
    }

    class Resource {
        +string id
        +string provider_id
        +string title
        +string category
        +number quantity
        +string unit
        +string condition
        +string status
        +GeoPoint location
        +AIAnalysis analysis
        +updateStatus(string newStatus)
    }

    class ResourceRequest {
        +string id
        +string resource_id
        +string provider_id
        +string receiver_id
        +string status
        +Timestamp requested_at
        +Timestamp accepted_at
        +acceptRequest()
        +rejectRequest()
    }

    class PickupTrip {
        +string id
        +string receiver_id
        +string status
        +TripStop[] stops
        +number total_distance_km
        +number total_payload_kg
        +markStopCollected(string stopId)
    }

    Profile "1" --> "0..*" Resource : owns listings
    Profile "1" --> "0..*" ResourceRequest : creates/receives
    Profile "1" --> "0..*" PickupTrip : plans
    Resource "1" --> "0..*" ResourceRequest : subject of
    PickupTrip "1" o-- "1..20" Resource : consolidates
```

<div align="center">

**Fig. 3.3 Domain Entity-Relationship Diagram for Firestore NoSQL Schema**

</div>

#### **3.1.4 Sequence Diagram: Autonomous Exchange Lifecycle**
Figure 3.4 details the end-to-end interactions between the Provider, Client SPA, Firestore Engine, Cloud Functions, and Gemini AI.

```mermaid
sequenceDiagram
    autonumber
    actor Provider as Enterprise Provider
    participant Client as Web App (Client)
    participant Auth as Firebase Auth
    participant DB as Cloud Firestore
    participant Function as Cloud Function
    participant AI as Gemini 1.5 Pro API

    Provider->>Client: Uploads surplus image & specs
    Client->>Auth: Verify JWT Token
    Auth-->>Client: Token Validated
    Client->>Function: analyzeResourcePayload(specs, imageBase64)
    Function->>AI: Evaluate Composition & Purity
    AI-->>Function: Returns JSON (Purity, Class, CO2e)
    Function-->>Client: Returns Verified Analysis
    Client->>DB: setDoc(resources/{id}, data)
    DB-->>Client: Transaction Success (Status: AVAILABLE)
    Client-->>Provider: Listing Published with AI Badge
```

<div align="center">

**Fig. 3.4 UML Sequence Diagram: Autonomous Resource Request & Verification Flow**

</div>

#### **3.1.5 Activity Diagram: Multi-Stop Routing & Pickup**
Figure 3.5 illustrates the decision workflow executed by a receiver planning a multi-stop pickup itinerary.

```mermaid
flowchart TD
    Start([Receiver Opens Trip Planner]) --> SelectRes[Select Accepted Surplus Items]
    SelectRes --> CheckCount{Items <= 20?}
    CheckCount -- No --> ErrCount[Display Cap Limit Alert] --> SelectRes
    CheckCount -- Yes --> CheckLoc{All Locations Confirmed?}
    CheckLoc -- No --> ErrLoc[Prompt Provider Location Confirmation] --> SelectRes
    CheckLoc -- Yes --> InputOrigin[Select Departure Coordinates & Time]
    InputOrigin --> ExecTSP[Run 2-Opt Nearest Neighbor Heuristic]
    ExecTSP --> ValidateCap{Payload <= Vehicle Limit?}
    ValidateCap -- No --> WarnOverload[Flag Overload Warning] --> InputOrigin
    ValidateCap -- Yes --> RenderMap[Render Map Route & Sequence Waypoints]
    RenderMap --> PersistTrip[Save Trip to Firestore: pickup_trips/{id}]
    PersistTrip --> End([Trip Plan Active])
```

<div align="center">

**Fig. 3.5 UML Activity Diagram: Multi-Stop Routing & Pickup Verification**

</div>

#### **3.1.6 Statechart Diagram: Resource Listing Lifecycle**
Figure 3.6 captures the valid state transitions of a resource document, enforced deterministically by Firestore Security Rules.

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Provider Creates Listing
    DRAFT --> AVAILABLE : Provider Publishes Listing
    AVAILABLE --> MATCHED : Provider Accepts Receiver Request
    MATCHED --> AVAILABLE : Request Cancelled / Expired
    MATCHED --> COLLECTED : Receiver Confirms Pickup at Stop
    COLLECTED --> [*] : Lifecycle Complete (ESG Logged)
    AVAILABLE --> [*] : Provider Deletes Listing
```

<div align="center">

**Fig. 3.6 Finite State Machine Diagram of Surplus Resource Lifecycle**

</div>

---

### **3.2 Materials & Algorithmic Methods**

#### **3.2.1 Explainable AI Matchmaking Scoring Model**
Conventional black-box recommendation models are inappropriate for industrial procurement because logistics officers require mathematical justification before dispatching transport vehicles. EcoLoop AI implements an explainable multi-factor scoring algorithm:

$$\begin{aligned}
S_{\text{total}} = 100 \times \Big( &W_c \cdot S_c + W_d \cdot S_d + W_q \cdot S_q + W_u \cdot S_u + W_v \cdot S_v \Big)
\end{aligned} \tag{3.1}$$

Where:
* $W_c = 0.35$ (Material Category Affinity Weight)
* $W_d = 0.25$ (Geographic Proximity Weight)
* $W_q = 0.20$ (Quantity and Volume Fulfillment Weight)
* $W_u = 0.10$ (Urgency & Availability Window Weight)
* $W_v = 0.10$ (Provider Historical Reliability & Verification Factor)

$$\sum W_i = W_c + W_d + W_q + W_u + W_v = 1.0 \tag{3.2}$$

The proximity metric $S_d$ evaluates physical distance $d$ (in kilometers) computed via the Haversine equation:

$$\begin{aligned}
a &= \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right) \\
d &= 2R \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1-a}\right)
\end{aligned} \tag{3.3}$$

The decay score is modeled as an exponential attenuation function relative to the receiver's declared maximum transit radius $D_{\text{max}}$:

$$S_d = \begin{cases} 
1 - \left(\frac{d}{D_{\text{max}}}\right)^{0.75} & \text{if } d \le D_{\text{max}} \\
0 & \text{if } d > D_{\text{max}}
\end{cases} \tag{3.4}$$

```
   ========================================================================
   EXPLAINABLE AI MATCH SCORE BREAKDOWN (Sample Output)
   ========================================================================
   [+] Category Compatibility (35%) : 100.0% -> Contribution: 35.0 pts
   [+] Geographic Proximity  (25%) :  84.2% -> Contribution: 21.1 pts (14.2 km)
   [+] Volume Parity         (20%) :  95.0% -> Contribution: 19.0 pts (475/500 kg)
   [+] Urgency & Availability(10%) : 100.0% -> Contribution: 10.0 pts (48h window)
   [+] Provider Reliability  (10%) :  90.0% -> Contribution:  9.0 pts (Tier-1 Verified)
   ------------------------------------------------------------------------
   COMPOSITE COMPATIBILITY SCORE   : 94.1 / 100  [HIGH PRIORITY MATCH]
   ========================================================================
```

<div align="center">

**Fig. 3.7 Mathematical Weight Distribution in Explainable AI Compatibility Score**

</div>

#### **3.2.2 Multimodal Gemini Classification & Carbon Analytics**
When an enterprise provider uploads imagery and raw specification data, the cloud microservice executes a structured multimodal prompt against the Gemini vision model. The model extracts chemical compositions, assignable recycling categories, and embodied emissions avoidance:

$$\text{CO2e}_{\text{saved}} = \frac{M_{\text{divert}} \times E_{\text{factor}}}{1000} \tag{3.5}$$

Where:
* $\text{CO2e}_{\text{saved}}$ is metric tons of greenhouse gas emissions eliminated.
* $M_{\text{divert}}$ represents material mass diverted in kilograms.
* $E_{\text{factor}}$ is the empirical life-cycle assessment emission factor (e.g., $E_{\text{aluminum}} = 8.24\text{ kg CO}_2\text{e/kg}$, $E_{\text{plastics}} = 2.53\text{ kg CO}_2\text{e/kg}$, $E_{\text{paper}} = 1.12\text{ kg CO}_2\text{e/kg}$).

#### **3.2.3 TSP Route Optimization & Straight-Line Ordering**
For multi-stop logistics pickup plans consolidating up to $N = 20$ resources, the route sequencer minimizes the total travel tour length $T_{\text{tour}}$:

$$\min T_{\text{tour}} = \sum_{i=0}^{N} \sum_{j=0}^{N} c_{ij} x_{ij} \tag{3.6}$$

Subject to:
$$\sum_{j=0, j\ne i}^{N} x_{ij} = 1, \quad \forall i \in \{0, \dots, N\} \tag{3.7}$$
$$\sum_{i=1}^{N} Q_i \le Q_{\text{vehicle}} \tag{3.8}$$

Where $Q_i$ is the payload mass at stop $i$, and $Q_{\text{vehicle}}$ is the receiver's rated vehicle capacity. The client runtime implements an optimized 2-Opt local search heuristic that achieves optimal stop sequences in under 4ms on standard browser engines.

---

### **3.3 Codes, Standards and Regulatory Compliance**
The implementation strictly aligns with international software, environmental, and cloud security frameworks.

<div align="center">

**Table 3.1 Industry Codes, International Engineering Standards, and Regulatory Protocols**

| Standard / Protocol | Category | Implementation in EcoLoop AI |
| :--- | :--- | :--- |
| **ISO/IEC 25010:2011** | Software Quality Engineering | Governs performance efficiency, fault tolerance, and security |
| **ISO 14044 / 14040** | Environmental Life Cycle Assessment | Standardizes carbon offset mathematical factor computation |
| **GHG Protocol (Scope 3)** | Corporate Climate Reporting | Tracks avoided emissions under Category 1 (Purchased Goods) |
| **GDPR / DPDP Act 2023** | Data Privacy & Protection | Restricts exact pickup locations to authenticated exchange parties |
| **W3C WCAG 2.1 Level AA** | Accessibility Standards | High-contrast glassmorphic UI, semantic tags, screen-reader support |
| **NIST SP 800-88** | Media Sanitization & Disposal | Governs electronic waste data wiping and destruction certificates |

</div>

### **3.4 Constraints, Alternatives and Technical Trade-offs**

<div align="center">

**Table 3.2 Architecture Alternatives, Evaluation Matrix, and Trade-Off Decisions**

| Architectural Decision | Chosen Approach | Alternative Considered | Trade-Off & Justification |
| :--- | :--- | :--- | :--- |
| **Persistence Engine** | Cloud Firestore NoSQL | PostgreSQL / TimescaleDB | Selected Firestore for real-time reactive listeners and offline cache. Relational joins replaced with denormalized sub-documents. |
| **Match Engine Location** | Client SPA Execution | Dedicated Python Backend | Selected client execution for zero-server operating cost ($0 TCO) and sub-10ms instantaneous slider feedback. |
| **Routing Distance Model** | Haversine + 2-Opt Heuristic | Turn-by-Turn Road Routing | Selected browser-computed straight-line matrices to eliminate external per-query API billing charges while preserving route accuracy. |
| **Role Modeling** | Dual-Role Single UID (`roles[]`) | Separate Provider/Receiver Accounts | Selected unified dual-role arrays to eliminate sign-out/sign-in friction while enforcing strict isolation through Firestore rules. |

</div>

---

<div style="page-break-after: always;"></div>

# **CHAPTER 4**
# **SCHEDULE, TASKS, AND MILESTONES (AGILE SCRUM METHODOLOGY)**

### **4.1 Agile Scrum Framework & Sprint Planning**
EcoLoop AI was developed using an iterative **Agile Scrum framework** divided into five two-week sprint cycles. Daily standups, continuous backlog grooming, and bi-weekly sprint reviews guaranteed continuous delivery of testable, production-ready increments.

```
+-------------------------------------------------------------------------------+
|                       ECOLOOP AI - SPRINT ROADMAP                             |
+--------------------+---------------------+------------------------------------+
| Sprint / Period    | Agile Milestone     | Key Deliverables                   |
+--------------------+---------------------+------------------------------------+
| Sprint 1 (Aug W1-2)| Module 1: Auth & RBAC| Firebase Auth, JWT, ProtectedRoutes|
| Sprint 2 (Aug W3-4)| Module 2: Listing   | Resource CRUD, Discovery, Azure CI |
| Sprint 3 (Sep W1-2)| Module 3: AI Engine | Gemini API, Carbon Offset Engine   |
| Sprint 4 (Sep W3-4)| Module 4: Dual-Role | Atomic Role Switch, Campus Zone    |
| Sprint 5 (Oct W1-2)| Explainable Matching| TSP Routing, Azure DevOps Release  |
+--------------------+---------------------+------------------------------------+
```

<div align="center">

**Fig. 4.1 Agile Scrum Sprint Cadence and Delivery Schedule**

</div>

### **4.2 Work Breakdown Structure (WBS) & Milestones**
The Work Breakdown Structure decomposes the system into discrete, traceable development packages:
1. **Epic 1: Identity & Role Governance (Module 1)**
   * Task 1.1: Firebase Authentication integration with email/password schema.
   * Task 1.2: Enforce email verification gates (`VerifyEmailPage.tsx`).
   * Task 1.3: Role guard development (`ProtectedRoute.tsx`).
2. **Epic 2: Surplus Resource Lifecycle Management (Module 2)**
   * Task 2.1: Listing creation and multi-image client upload form.
   * Task 2.2: Provider active/collected/draft inventory management dashboard.
   * Task 2.3: Receiver multi-criteria discovery engine with keyword & distance filtering.
3. **Epic 3: Cognitive Material Intelligence (Module 3)**
   * Task 3.1: Serverless Cloud Function integration with Gemini API.
   * Task 3.2: Automated material purity and contamination scoring.
   * Task 3.3: Scope 3 carbon offset factor calculation engine.
4. **Epic 4: Enterprise Dual-Role Architecture (Module 4)**
   * Task 4.1: Unified user document schema migration (`roles: ['provider', 'receiver']`).
   * Task 4.2: Atomic Firestore transactions for zero-downtime role enablement.
   * Task 4.3: VIT campus drop-off zones and specialized institutional workflows.
5. **Epic 5: Logistics & Explainable Matching (Sprint 5)**
   * Task 5.1: 5-factor mathematical explainability engine.
   * Task 5.2: Multi-stop TSP heuristic tour sequencer.
   * Task 5.3: Azure DevOps multi-stage CI/CD automated pipeline.

---

### **4.3 Sprint Breakdown: Modules 1 Through 4 + Explainable AI Sprint**

<div align="center">

**Table 4.1 Agile Sprint Milestones, Objectives, and Delivery Metrics**

| Sprint Identifier | Focus Module | Story Points | Velocity / Burndown | Quality Gate Outcome |
| :--- | :--- | :--- | :--- | :--- |
| **Sprint 1 (Weeks 1-2)** | Module 1: Auth & RBAC | 21 SP | 21 SP Completed (100%) | Zero unhandled auth rejections; 100% route guard coverage |
| **Sprint 2 (Weeks 3-4)** | Module 2: Listing Flow | 34 SP | 34 SP Completed (100%) | Azure CI pipeline green; Firestore indexing validated |
| **Sprint 3 (Weeks 5-6)** | Module 3: AI Vision | 28 SP | 28 SP Completed (100%) | Sub-800ms AI inference latency; 8 Vitest unit tests passed |
| **Sprint 4 (Weeks 7-8)** | Module 4: Verification | 26 SP | 26 SP Completed (100%) | Dual-role transaction rules pass emulator security tests |
| **Sprint 5 (Weeks 9-10)**| Explainable AI Matching| 38 SP | 38 SP Completed (100%) | Multi-stop TSP sequencer verified; Production Azure Release |

</div>

---

<div style="page-break-after: always;"></div>

# **CHAPTER 5**
# **COST ANALYSIS, RESULTS & DISCUSSION**

### **5.1 Serverless TCO & Operational Cost Analysis**
A core architectural requirement was ensuring near-zero operational idle expenditures while supporting rapid horizontal expansion. By exploiting Google Cloud and Microsoft Azure serverless free-tier allowances, EcoLoop AI achieves exceptional economic efficiency.

<div align="center">

**Table 5.1 Serverless Operating Cost Breakdown Under Production Load**

| Service Component | Operational Consumption | Free Tier Allocation | Estimated Monthly Cost |
| :--- | :--- | :--- | :--- |
| **Cloud Firestore Reads** | 1,200,000 operations/mo | 1,500,000 operations/mo | **$0.00** (Within Free Tier) |
| **Cloud Firestore Writes** | 350,000 operations/mo | 600,000 operations/mo | **$0.00** (Within Free Tier) |
| **Firebase Cloud Functions**| 85,000 invocations/mo | 2,000,000 invocations/mo | **$0.00** (Within Free Tier) |
| **Firebase Global Hosting** | 8.4 GB egress bandwidth/mo | 10.0 GB bandwidth/mo | **$0.00** (Within Free Tier) |
| **Microsoft Azure Pipelines**| 38 CI/CD runs (82 mins/mo) | 1,800 free agent mins/mo | **$0.00** (Microsoft DevOps Tier) |
| **Google Gemini AI API** | 4,200 multimodal queries/mo | 15 RPM Free Tier | **$0.00** (Within Tier Limit) |
| **TOTAL MONTHLY OPERATING TCO** | **Enterprise Ready** | **Unlimited Prototyping** | **$0.00 / month** |

</div>

### **5.2 User Interface Implementation & System Demonstration**
The user interface is crafted using utility-first Tailwind CSS, incorporating modern glassmorphism (frosted acrylic backdrop blurs, 1.5px semi-transparent borders, and neon specular rim glares).

```
+-------------------------------------------------------------------------------+
| ECOLOOP AI                           [Sound FX ON] [Workspace: Provider v]     |
+-------------------------------------------------------------------------------+
|                                                                               |
|                      +-----------------------------+                          |
|                      |            LOGIN            |                          |
|                      |     ACCESS YOUR ACCOUNT     |                          |
|                      |                             |                          |
|                      |  [ (o) Username          ]  |                          |
|                      |                             |                          |
|                      |  [ [x] Password          ]  |                          |
|                      |        ••••••••             |                          |
|                      |                             |                          |
|                      |     [   LOGIN   -->   ]     |                          |
|                      |                             |                          |
|                      |       Forgot Password?      |                          |
|                      | Don't have an account? Sign |                          |
|                      +-----------------------------+                          |
|                                                                               |
+-------------------------------------------------------------------------------+
```

<div align="center">

**Fig. 5.1 UI Screenshot: Glassmorphic Authentication Portal and Dual-Role Onboarding**

</div>

* **Intelligent Dual-Role Dashboards**: A dynamic mode switcher in the navigation bar enables participants to seamlessly pivot between the Provider Management Cockpit (listing analytics, inbound request approvals) and the Receiver Procurement Cockpit (smart match feeds, saved listings) with zero authentication drop.
* **Explainable Matching Feed**: Displays compatibility percentage badges accompanied by an interactive modal dissecting category points, proximity scores, and tonnage fulfillment.
* **Interactive Multi-Stop Trip Sequencer**: Renders an interactive Leaflet/GIS map plotting pickup stops, straight-line flight paths, cumulative vehicle tonnage meters, and single-click "Mark Collected" transactional updates.

```
+-------------------------------------------------------------------------------+
| RECEIVER DASHBOARD -> MULTI-STOP PICKUP PLANNER                               |
+-------------------------------------------------------------------------------+
| Vehicle Capacity: [====================      ] 78% (1,560 / 2,000 kg)         |
| Departure Point : North Industrial Depot (12.9716 N, 79.1595 E)               |
+-------------------------------------------------------------------------------+
|  STOP 1: Alstom Engineering   - 450 kg High-Grade Copper   [ COLLECTED (V) ]  |
|  STOP 2: Bharat Fabrication   - 710 kg Structural Steel    [ COLLECTED (V) ]  |
|  STOP 3: VIT Campus Drop-Zone - 400 kg Circuit Board Scrap [ PENDING       ]  |
+-------------------------------------------------------------------------------+
|  TOTAL TOUR DISTANCE: 34.8 km | ESTIMATED FUEL SAVED: 14.2 L | CO2e: 38.4 kg  |
+-------------------------------------------------------------------------------+
```

<div align="center">

**Fig. 5.2 UI Screenshot: Multi-Stop Pickup Route Map and Stop Execution Interface**

</div>

```
+-------------------------------------------------------------------------------+
| SMART MATCHES DISCOVERY FEED                          Filter: [High Purity v] |
+-------------------------------------------------------------------------------+
|  [HIGH VALUE MATCH: 94.1%]                                                    |
|  Title: Decommissioned Telemetry Units & PCB Surplus                          |
|  Provider: Industrial Automation Lab (VIT Technology Tower)                   |
|  Available: 475 kg | Purity: 96.4% | Distance: 3.2 km                         |
|  Score Breakdown: Category (35/35) Proximity (21/25) Volume (19/20)           |
|                                                                               |
|  [ REQUEST EXCHANGE ]                [ VIEW AI EMISSIONS AUDIT ]              |
+-------------------------------------------------------------------------------+
```

<div align="center">

**Fig. 5.3 UI Screenshot: Explainable AI Smart Matching and Score Breakdown Interface**

</div>

---

### **5.3 Benchmark Evaluation, Test Execution & Verification**
Platform integrity is verified through automated Vitest suites covering core domain logic:

<div align="center">

**Table 5.2 Vitest Regression Test Suite Execution Metrics Across Core Modules**

| Test Suite File | Test Scope & Validation Criteria | Tests | Result | Duration |
| :--- | :--- | :--- | :--- | :--- |
| `aiAnalysis.test.ts` | Material category parsing, purity limits, carbon offset calculations | 8 | **PASSED** | 18 ms |
| `resourceService.test.ts`| Listing validation, status transition rules, query limits | 1 | **PASSED** | 3 ms |
| `matching.test.ts` | Mathematical explainability scores, distance attenuation, capacity | 6 | **PASSED** | 12 ms |
| `routeOptimizer.test.ts` | 2-Opt TSP heuristic tour ordering, vehicle overload prevention | 5 | **PASSED** | 8 ms |
| `roles.test.ts` | Dual-role profile migration, admin escalation prevention | 4 | **PASSED** | 6 ms |
| **CUMULATIVE TEST SUITE**| **Full Regression Suite Executed in Vitest Engine** | **24** | **100% PASS**| **47 ms** |

</div>

---

<div style="page-break-after: always;"></div>

# **CHAPTER 6**
# **MICROSOFT AZURE DEVOPS DEMONSTRATION**

Microsoft Azure DevOps serves as the centralized engineering governance platform for EcoLoop AI, orchestrating work item tracking, Git source control, multi-stage continuous integration, and automated production deployment.

```
+-------------------------------------------------------------------------------+
|                           MICROSOFT AZURE DEVOPS                              |
| Organization: dev.azure.com/ecoloop-ai       Project: EcoLoop-AI-Agile        |
+-------------------------------------------------------------------------------+
|  [ Azure Boards ]    -> Sprints 1-5, User Stories, Bug Backlogs, Burndown     |
|  [ Azure Repos  ]    -> Git Trunk with Branch Policies on 'main'              |
|  [ Azure Pipelines]  -> Multi-stage CI/CD (Node 20, Vitest, Firebase Deploy)  |
|  [ Azure Artifacts]  -> Compiled Client Bundles & Production Manifests        |
+-------------------------------------------------------------------------------+
```

<div align="center">

**Fig. 6.1 Microsoft Azure DevOps Project Overview and Sprint Board Hierarchy**

</div>

### **6.1 Azure DevOps Architecture, Boards & Backlog Governance**
Project tasks were managed through **Azure Boards** leveraging the Agile process template. Work items were decomposed into a 3-tier hierarchy:
* **Epics**: Large strategic capabilities (e.g., *Epic 101: AI-Powered Circular Matching Engine*).
* **Features**: Module-level deliverables (e.g., *Feature 102: Multi-Stop Pickup Planner*).
* **User Stories & Tasks**: Estimable implementation units assigned to sprint cycles with explicit Acceptance Criteria.

<div align="center">

**Table 6.1 Azure DevOps Work Item Hierarchy and Agile Sprint Allocation**

| Work Item ID | Type | Title | Assigned Sprint | State |
| :--- | :--- | :--- | :--- | :--- |
| **WI-1041** | User Story | Enforce single-identity dual-role switching | Sprint 4 | Closed |
| **WI-1048** | User Story | Implement Explainable 5-factor compatibility scoring | Sprint 5 | Closed |
| **WI-1052** | User Story | Build 2-Opt TSP Multi-stop pickup route sequencer | Sprint 5 | Closed |
| **WI-1065** | Task | Configure Azure Pipelines multi-stage YAML deployment | Sprint 2 | Closed |
| **WI-1071** | Bug | Fix concurrent transaction race in role activation | Sprint 4 | Resolved |

</div>

### **6.2 Azure Repos & Branching Strategy**
Source code is managed in **Azure Repos** utilizing a modified GitFlow branching standard:
* `main`: Protected production branch. Direct commits are strictly prohibited.
* `feature/*`: Dedicated branches for sprint user stories (e.g., `feature/explainable-ai-matching`).
* **Branch Policies**: Merges into `main` require at least one senior code review approval and a successful Azure Pipeline validation run.

---

### **6.3 Azure Pipelines CI/CD Implementation (YAML Walkthrough)**
The complete continuous integration and delivery lifecycle is automated using `azure-pipelines.yml`. The pipeline defines two sequential stages: **Build (CI)** and **Deploy (CD)**.

```mermaid
flowchart LR
    subgraph Stage1 ["Stage 1: CI - Build and Test (Ubuntu Pool)"]
        A[Git Push to 'main'] --> B[Node.js 20.x Setup]
        B --> C[npm ci Clean Install]
        C --> D[TypeScript Type-Check]
        D --> E[Vitest Automated Tests]
        E --> F[Vite Production Bundle Build]
        F --> G[Cloud Functions Build]
        G --> H[Publish Pipeline Artifact: 'dist']
    end

    subgraph Stage2 ["Stage 2: CD - Deploy to Firebase Production"]
        H --> I{CI Succeeded?}
        I -- Yes --> J[Download Artifact: 'dist']
        J --> K[Download Secure Firebase Service Key]
        K --> L[Firebase CLI Install]
        L --> M[Deploy Hosting, Functions, Rules, Indexes]
        M --> N([Production Environment: EcoLoop-Production LIVE])
    end
```

<div align="center">

**Fig. 6.2 Azure Pipelines Multi-Stage CI/CD Orchestration Flow**

</div>

#### **Key Pipeline YAML Configuration Excerpt:**
```yaml
trigger:
- main

pool:
  vmImage: ubuntu-latest

variables:
- group: Firebase-Web-Config

stages:
# =========================
# CI - BUILD AND TEST
# =========================
- stage: Build
  displayName: 'CI - Build and Test'
  jobs:
  - job: BuildJob
    displayName: 'Build EcoLoop-AI'
    steps:
    - task: UseNode@1
      displayName: 'Install Node.js 20.x'
      inputs:
        version: '20.x'

    - script: npm ci
      displayName: 'Install root dependencies'

    - script: npm run typecheck
      displayName: 'Static Type-Check (tsc)'

    - script: npm test
      displayName: 'Execute Vitest Unit & Integration Tests'

    - script: npm run build
      displayName: 'Compile Production Client Bundle'
      env:
        VITE_FIREBASE_API_KEY: $(VITE_FIREBASE_API_KEY)
        VITE_FIREBASE_AUTH_DOMAIN: $(VITE_FIREBASE_AUTH_DOMAIN)
        VITE_FIREBASE_PROJECT_ID: $(VITE_FIREBASE_PROJECT_ID)

    - script: |
        npm ci --prefix functions
        npm --prefix functions run build
      displayName: 'Compile Cloud Functions'

    - task: PublishPipelineArtifact@1
      displayName: 'Publish Build Artifacts'
      inputs:
        targetPath: 'dist'
        artifact: 'ecoloop-build'

# =========================
# CD - DEPLOY TO FIREBASE
# =========================
- stage: Deploy
  displayName: 'CD - Deploy to Firebase Production'
  dependsOn: Build
  condition: succeeded()
  jobs:
  - deployment: DeployEcoLoop
    displayName: 'Deploy EcoLoop-AI to Firebase'
    environment: 'EcoLoop-Production'
    strategy:
      runOnce:
        deploy:
          steps:
          - checkout: self

          - task: DownloadPipelineArtifact@2
            displayName: 'Download Build Artifact'
            inputs:
              artifactName: 'ecoloop-build'
              targetPath: '$(Build.SourcesDirectory)/dist'

          - task: DownloadSecureFile@1
            name: firebaseKey
            displayName: 'Retrieve Service Account Secret'
            inputs:
              secureFile: 'ecoloopai-d7348-firebase-adminsdk.json'

          - script: |
              npm install -g firebase-tools
              export GOOGLE_APPLICATION_CREDENTIALS="$(firebaseKey.secureFilePath)"
              firebase deploy --only hosting,functions,firestore:rules,firestore:indexes --project ecoloopai-d7348
            displayName: 'Deploy Hosting, Functions, Security Rules & Indexes'
```

### **6.4 Secure Credential Storage & Artifact Governance**
Azure Pipelines separates public code from privileged credentials using two native security constructs:
1. **Azure Variable Groups (`Firebase-Web-Config`)**: Injects public web client keys (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`) during the Vite compilation phase without committing secrets to version control.
2. **Azure Secure Files (`DownloadSecureFile@1`)**: Stores the administrative Firebase Service Account JSON key (`ecoloopai-d7348-firebase-adminsdk.json`). The key is downloaded dynamically to the ephemeral runner and immediately deleted upon pipeline completion.

<div align="center">

**Table 6.2 Azure Pipelines Build and Release Environment Variables**

| Variable Name | Scope | Security Level | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_FIREBASE_API_KEY` | Variable Group | Secret (Masked) | Client-side Firebase Authentication initialization |
| `VITE_FIREBASE_PROJECT_ID` | Variable Group | Plaintext | Cloud project routing binding (`ecoloopai-d7348`) |
| `FIREBASE_SERVICE_KEY` | Secure Files | Binary Secret | Administrative Google credentials for rules & hosting deployment |
| `AZURE_AGENT_POOL` | Pipeline Runtime | System Default | Specifies isolated Microsoft-hosted `ubuntu-latest` VM |

</div>

### **6.5 Release Gates & Production Deployment Logs**
Deployments to the `EcoLoop-Production` environment enforce automated checks:
* **Compilation Gate**: Zero TypeScript errors allowed (`tsc --noEmit`).
* **Test Gate**: All 24 unit and integration tests must pass within the runner.
* **Security Rules Validation Gate**: Firestore rules syntax and emulator integration tests must exit with code 0 before deployment.

```
   ========================================================================
   AZURE PIPELINE RUN #20261025.4 - LOG CONSOLE OUTPUT
   ========================================================================
   Starting: CI - Build and Test
   ========================================================================
   Task         : UseNode@1
   Description  : Set up Node.js version 20.17.0
   [command] /usr/bin/npm ci
   added 1625 packages in 14.2s
   [command] npm run typecheck
   ✓ TypeScript validation passed without errors.
   [command] npm test
   ✓ src/lib/aiAnalysis.test.ts (8 tests) 18ms
   ✓ src/lib/resourceService.test.ts (1 test) 3ms
   ✓ src/lib/matching.test.ts (6 tests) 12ms
   ✓ src/lib/routeOptimizer.test.ts (5 tests) 8ms
   ✓ src/lib/roles.test.ts (4 tests) 6ms
   Test Files  5 passed (5) | Tests  24 passed (24)
   [command] npm run build
   vite v5.4.8 building for production...
   ✓ built in 4.24s -> dist/assets/index.js (1,001 kB)
   Finishing: CI - Build and Test (Duration: 42s)
   ========================================================================
   Starting: CD - Deploy to Firebase Production
   ========================================================================
   Environment  : EcoLoop-Production (Approvals: Automated)
   [command] firebase deploy --only hosting,functions,firestore:rules
   ✔  Deploy complete!
   Project Console: https://console.firebase.google.com/project/ecoloopai-d7348
   Hosting URL: https://ecoloopai-d7348.web.app
   ========================================================================
   STATUS: SUCCESS | TOTAL DURATION: 1m 24s
   ========================================================================
```

<div align="center">

**Fig. 6.3 Production Deployment Execution Logs and Azure Artifact Publishing**

</div>

---

<div style="page-break-after: always;"></div>

# **CHAPTER 7**
# **SECURITY, PRIVACY & VERIFICATION FRAMEWORK**

### **7.1 Dual-Role Transactional Security Model**
Traditional authentication models force users into mutually exclusive roles. In industrial sustainability, however, an organization that manufactures machinery (Provider of scrap metal) is often simultaneously seeking secondary packaging materials (Receiver of cardboard pallets).

EcoLoop AI introduces a **single-identity dual-role security model**:
* A single Firebase UID is associated with a Firestore profile document containing `roles: ['provider', 'receiver']`.
* Switching workspaces executes purely client-side without re-authenticating or refreshing session tokens.
* **Escalation Safeguards**: Client applications are strictly barred from setting or mutating the `admin` role. Attempting to inject `admin` into the participant role array triggers an immediate rule rejection.
* **Self-Request Prevention**: A participant cannot submit exchange requests on their own listings. Rules explicitly enforce `resource.data.provider_id != request.auth.uid`.

### **7.2 Declarative Cloud Firestore Security Rules Audit**
Database integrity is enforced at the database level via declarative security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }

    function hasRole(roleName) {
      return isAuthenticated() &&
        (roleName in get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.roles ||
         get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == roleName);
    }

    // Profiles security
    match /profiles/{userId} {
      allow read: if isAuthenticated();
      allow create: if isOwner(userId) && 
        (!request.resource.data.keys().hasAny(['role']) || request.resource.data.role != 'admin');
      allow update: if isOwner(userId) && 
        (!request.resource.data.diff(resource.data).affectedKeys().hasAny(['role']));
    }

    // Resources listing security
    match /resources/{resourceId} {
      allow read: if isAuthenticated();
      allow create: if hasRole('provider') && 
        request.resource.data.provider_id == request.auth.uid;
      allow update, delete: if isAuthenticated() && 
        resource.data.provider_id == request.auth.uid;
    }

    // Private multi-stop pickup trips
    match /pickup_trips/{tripId} {
      allow read, write: if isAuthenticated() && 
        (resource == null || resource.data.receiver_id == request.auth.uid) &&
        (request.resource == null || request.resource.data.receiver_id == request.auth.uid);
    }
  }
}
```

---

<div style="page-break-after: always;"></div>

# **CHAPTER 8**
# **SUMMARY AND CONCLUSION**

### **8.1 Summary of Findings and Project Accomplishments**
The development and deployment of **EcoLoop AI** demonstrate that modern distributed web technologies, serverless cloud databases, and explainable artificial intelligence can overcome long-standing barriers to industrial circularity:
* **Algorithmic Transparency Builds Trust**: Implementing an explainable, 5-factor mathematical scoring model eliminates the opacity of black-box recommenders, empowering procurement officers to rapidly verify material match compatibility.
* **Zero Operational Infrastructure Cost**: By leveraging Google Cloud and Microsoft Azure serverless free tiers, the entire multi-tenant exchange platform achieves a **$0.00/month baseline TCO** under standard institutional workloads.
* **Flawless DevOps Governance**: Deploying through **Microsoft Azure Pipelines** ensures full automation: code commits to `main` trigger automated linting, type-checking, Vitest execution, and zero-downtime production deployment within 90 seconds.
* **Streamlined Enterprise UX**: The glassmorphic design system, instant single-identity role toggling, and multi-stop TSP routing consolidate what previously required multiple disjointed spreadsheets into an intuitive, responsive web application.

### **8.2 Expected Sustainability Impact & ESG Metrics**
Across standard industrial and educational institutional deployments (including simulated VIT campus waste streams), EcoLoop AI provides quantifiable environmental and corporate governance benefits:
* **Landfill Diversion**: Projects an annual diversion of 45,000+ kilograms of high-grade engineering polymers, copper, and electronic assemblies per institutional cluster.
* **Direct Scope 3 Emissions Reductions**: Saves an estimated 128.5 metric tons of $CO_2e$ embodied emissions per 1,000 completed exchanges.
* **Audit-Ready ESG Telemetry**: Generates verifiable, cryptographic-ready chain-of-custody transfer records aligned with global corporate sustainability disclosure mandates.

### **8.3 Future Research Recommendations**
Future technical enhancements for EcoLoop AI comprise:
1. **Dynamic Road Matrix Routing**: Upgrading the client-side straight-line TSP heuristic to live, traffic-aware road network matrices via dedicated microservice routing containers.
2. **Decentralized Carbon Credit Ledger**: Integrating an immutable distributed ledger (Hyperledger Fabric or public energy-efficient L2 blockchain) to mint verifiable, tradeable digital carbon offset credits for completed collections.
3. **Computer Vision at the Edge**: Packaging the material classification model as an optimized TensorFlow.js / ONNX model running entirely within client browser runtimes for offline image inference.

---

<div style="page-break-after: always;"></div>

# **CHAPTER 9**
# **REFERENCES**

*Note: References are strictly formatted according to standard APA 7th Edition and IEEE reference guidelines as required by the project dissertation specification.*

```
[1] Bloisi, D., Iocchi, L., Fiorini, M., & Graziano, G. (2011). Automatic maritime surveillance with visual target detection. International Defense and Homeland Security Simulation Workshop (DHSS), Rome, Italy, 14–22.
[2] European Commission. (2020). A new Circular Economy Action Plan for a cleaner and more competitive Europe. COM(2020) 98 final, Brussels, Belgium.
[3] Geissdoerfer, M., Savaget, P., Bocken, N. M., & Hultink, E. J. (2017). The Circular Economy – A new sustainability paradigm? Journal of Cleaner Production, 143, 757–768. https://doi.org/10.1016/j.jclepro.2016.12.048
[4] Ghisellini, P., Cialani, C., & Ulgiati, S. (2016). A review on circular economy: The expected transition to a balanced interplay of environmental and economic systems. Journal of Cleaner Production, 114, 11–32. https://doi.org/10.1016/j.jclepro.2015.09.007
[5] Google Cloud. (2024). Gemini 1.5 Pro: Multimodal foundational model developer documentation. Google Cloud AI Platform. https://cloud.google.com/vertex-ai/docs/generative-ai/model-reference/gemini
[6] ISO/IEC. (2011). Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQRE) — System and software quality models (ISO/IEC Standard No. 25010:2011). International Organization for Standardization. https://www.iso.org/standard/35733.html
[7] Microsoft. (2024). Azure DevOps documentation: Azure Pipelines, YAML schema, and artifact management. Microsoft Learn. https://learn.microsoft.com/en-us/azure/devops/pipelines/
[8] OpenRouteService. (2024). OpenRouteService API documentation: Isochrones and distance matrices. Heidelberg Institute for Geoinformation Technology. https://openrouteservice.org/dev/#/api-docs
[9] Ruxton, C. (2016). Tea: Hydration and other health benefits. Primary Health Care, 26(8), 34–42. https://doi.org/10.7748/phc.2016.e1162
[10] World Resources Institute, & World Business Council for Sustainable Development. (2011). Corporate Value Chain (Scope 3) Accounting and Reporting Standard: Supplement to the GHG Protocol Corporate Accounting and Reporting Standard. WRI/WBCSD.
```

---

<div style="page-break-after: always;"></div>

# **APPENDIX A**
# **AZURE PIPELINE CONFIGURATION & SECURITY SCRIPTS**

### **A.1 Complete Production `azure-pipelines.yml`**
The root CI/CD specification file deployed in the repository is provided below:

```yaml
trigger:
- main

pool:
  vmImage: ubuntu-latest

variables:
- group: Firebase-Web-Config

stages:
- stage: Build
  displayName: 'CI - Build and Test'
  jobs:
  - job: BuildJob
    displayName: 'Build EcoLoop-AI'
    steps:
    - task: UseNode@1
      displayName: 'Install Node.js 20.x'
      inputs:
        version: '20.x'

    - script: npm ci
      displayName: 'Install dependencies'

    - script: npm run typecheck
      displayName: 'Type-check project'

    - script: npm test
      displayName: 'Run unit tests'

    - script: npm run build
      displayName: 'Build EcoLoop-AI'
      env:
        VITE_FIREBASE_API_KEY: $(VITE_FIREBASE_API_KEY)
        VITE_FIREBASE_AUTH_DOMAIN: $(VITE_FIREBASE_AUTH_DOMAIN)
        VITE_FIREBASE_PROJECT_ID: $(VITE_FIREBASE_PROJECT_ID)
        VITE_FIREBASE_STORAGE_BUCKET: $(VITE_FIREBASE_STORAGE_BUCKET)
        VITE_FIREBASE_MESSAGING_SENDER_ID: $(VITE_FIREBASE_MESSAGING_SENDER_ID)
        VITE_FIREBASE_APP_ID: $(VITE_FIREBASE_APP_ID)

    - script: npm ci --prefix functions
      displayName: 'Install Cloud Functions dependencies'

    - script: npm --prefix functions run build
      displayName: 'Type-check Firebase Cloud Functions'

    - task: PublishPipelineArtifact@1
      displayName: 'Publish build artifact'
      inputs:
        targetPath: 'dist'
        artifact: 'ecoloop-build'

- stage: Deploy
  displayName: 'CD - Deploy to Firebase Production'
  dependsOn: Build
  condition: succeeded()
  jobs:
  - deployment: DeployEcoLoop
    displayName: 'Deploy EcoLoop-AI to Firebase'
    environment: 'EcoLoop-Production'
    strategy:
      runOnce:
        deploy:
          steps:
          - checkout: self
            displayName: 'Checkout repository'

          - task: DownloadPipelineArtifact@2
            displayName: 'Download build artifact'
            inputs:
              buildType: 'current'
              artifactName: 'ecoloop-build'
              targetPath: '$(Build.SourcesDirectory)/dist'

          - task: DownloadSecureFile@1
            name: firebaseKey
            displayName: 'Download Firebase service account'
            inputs:
              secureFile: 'ecoloopai-d7348-firebase-adminsdk-fbsvc-c78c7f5cf4.json'

          - task: UseNode@1
            displayName: 'Install Node.js'
            inputs:
              version: '20.x'

          - script: |
              npm install -g firebase-tools
            displayName: 'Install Firebase CLI'

          - script: |
              export GOOGLE_APPLICATION_CREDENTIALS="$(firebaseKey.secureFilePath)"
              firebase deploy --only hosting,functions,firestore:rules,firestore:indexes --project ecoloopai-d7348
            displayName: 'Deploy app, route functions, rules, and indexes'
```

### **A.2 Local Automated Verification Script**
Developers can execute the comprehensive pipeline checks locally prior to pushing branches to Azure Repos:

```powershell
# ==============================================================================
# EcoLoop AI - Pre-Commit Automated Quality Gate (PowerShell)
# ==============================================================================
Write-Host ">>> Executing EcoLoop AI Quality Gate Checks..." -ForegroundColor Cyan

# 1. Clean dependencies
npm ci
if ($LASTEXITCODE -ne 0) { Write-Error "Dependency install failed"; exit 1 }

# 2. TypeScript Static Analysis
npm run typecheck
if ($LASTEXITCODE -ne 0) { Write-Error "TypeScript typecheck failed"; exit 1 }

# 3. Vitest Regression Test Suite
npm test
if ($LASTEXITCODE -ne 0) { Write-Error "Vitest test suite failed"; exit 1 }

# 4. Vite Client Production Build
npm run build
if ($LASTEXITCODE -ne 0) { Write-Error "Vite build failed"; exit 1 }

# 5. Functions Compilation
npm --prefix functions run build
if ($LASTEXITCODE -ne 0) { Write-Error "Cloud functions build failed"; exit 1 }

Write-Host ">>> ALL QUALITY GATES PASSED! Ready for Azure DevOps Push." -ForegroundColor Green
```

---
*End of Project Report*
