# scripts/generate_drawio_diagrams.py
import os
import xml.etree.ElementTree as ET
from xml.dom import minidom

workspace_dir = r"c:\Users\srish\Downloads\ECOLOOP-AI_AGILE_PROJECT"
artifacts_dir = r"C:\Users\srish\.gemini\antigravity\brain\29d22584-dd21-41e9-a182-b964bebc611f"

def prettify(elem):
    rough_string = ET.tostring(elem, 'utf-8')
    reparsed = minidom.parseString(rough_string)
    return reparsed.toprettyxml(indent="  ")

# ==============================================================================
# 1. PRIMARY WORKFLOW XML BUILDER
# ==============================================================================
def create_workflow_diagram():
    diagram = ET.Element('diagram', {
        'id': 'WorkflowDiagram',
        'name': '3.1.2 Resource Listing and Redistribution Workflow'
    })
    model = ET.SubElement(diagram, 'mxGraphModel', {
        'dx': '1422', 'dy': '794', 'grid': '1', 'gridSize': '10',
        'guides': '1', 'tooltips': '1', 'connect': '1', 'arrows': '1',
        'fold': '1', 'page': '1', 'pageScale': '1',
        'pageWidth': '1400', 'pageHeight': '1800',
        'background': '#F8FAFC', 'math': '0', 'shadow': '1'
    })
    root = ET.SubElement(model, 'root')
    ET.SubElement(root, 'mxCell', {'id': '0'})
    ET.SubElement(root, 'mxCell', {'id': '1', 'parent': '0'})

    # Title Banner
    title_cell = ET.SubElement(root, 'mxCell', {
        'id': 'title_banner',
        'value': '<h2 style="margin:0;color:#0F172A;">EcoLoop AI: Resource Listing and Redistribution Workflow</h2><p style="margin:2px 0 0 0;font-size:12px;color:#475569;">Primary End-to-End Operational Lifecycle &middot; Section 3.1.2 Specification</p>',
        'style': 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;shadow=1;align=center;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(title_cell, 'mxGeometry', {'x': '40', 'y': '20', 'width': '1280', 'height': '60', 'as': 'geometry'})

    # Swimlanes
    # Lane 1: Provider
    lane1 = ET.SubElement(root, 'mxCell', {
        'id': 'lane_provider',
        'value': 'PROVIDER / SURPLUS GENERATOR',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=35;fillColor=#F0F9FF;strokeColor=#0284C7;strokeWidth=2;fontFamily=Helvetica;fontSize=13;fontStyle=1;fontColor=#0369A1;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(lane1, 'mxGeometry', {'x': '40', 'y': '100', 'width': '380', 'height': '1560', 'as': 'geometry'})

    # Lane 2: EcoLoop AI Core Platform
    lane2 = ET.SubElement(root, 'mxCell', {
        'id': 'lane_system',
        'value': 'ECOLOOP AI CORE PLATFORM & CLOUD BACKEND',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=35;fillColor=#F8FAFC;strokeColor=#475569;strokeWidth=2;fontFamily=Helvetica;fontSize=13;fontStyle=1;fontColor=#1E293B;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(lane2, 'mxGeometry', {'x': '440', 'y': '100', 'width': '480', 'height': '1560', 'as': 'geometry'})

    # Lane 3: Receiver
    lane3 = ET.SubElement(root, 'mxCell', {
        'id': 'lane_receiver',
        'value': 'RECEIVER / MATERIAL RECLAIMER',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=35;fillColor=#F0FDF4;strokeColor=#16A34A;strokeWidth=2;fontFamily=Helvetica;fontSize=13;fontStyle=1;fontColor=#15803D;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(lane3, 'mxGeometry', {'x': '940', 'y': '100', 'width': '380', 'height': '1560', 'as': 'geometry'})

    # --- NODES ---
    # Helper to add node
    def add_box(cid, pid, val, x, y, w, h, style):
        c = ET.SubElement(root, 'mxCell', {
            'id': cid, 'value': val, 'style': style, 'vertex': '1', 'parent': pid
        })
        ET.SubElement(c, 'mxGeometry', {'x': str(x), 'y': str(y), 'width': str(w), 'height': str(h), 'as': 'geometry'})
        return c

    # Helper to add edge
    def add_connector(eid, sid, tid, val="", style=None, points=None):
        def_style = 'edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#334155;strokeWidth=1.8;endArrow=classic;endFill=1;fontSize=11;fontStyle=1;'
        if style:
            def_style = style
        e = ET.SubElement(root, 'mxCell', {
            'id': eid, 'value': val, 'style': def_style, 'edge': '1', 'source': sid, 'target': tid, 'parent': '1'
        })
        geo = ET.SubElement(e, 'mxGeometry', {'relative': '1', 'as': 'geometry'})
        if points:
            pts = ET.SubElement(geo, 'Array', {'as': 'points'})
            for px, py in points:
                ET.SubElement(pts, 'mxPoint', {'x': str(px), 'y': str(py)})
        return e

    # Provider Nodes
    style_start = 'ellipse;whiteSpace=wrap;html=1;fillColor=#E0F2FE;strokeColor=#0284C7;strokeWidth=2;fontColor=#0369A1;fontStyle=1;fontSize=12;shadow=1;'
    add_box('node_start', 'lane_provider', 'Start: User Access', 100, 60, 180, 45, style_start)

    style_action_p = 'rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#0284C7;strokeWidth=1.5;fontColor=#0F172A;fontSize=11;align=left;spacingLeft=10;shadow=1;'
    add_box('node_auth', 'lane_provider', '<b>1. Register / Sign In</b><br>&bull; Email / Password Credentials<br>&bull; Firebase Auth Token (JWT)<br>&bull; Dual-Role Profile Initialized', 60, 140, 260, 65, style_action_p)

    add_box('node_create', 'lane_provider', '<b>2. Provider Creates Listing</b><br>&bull; Material Title & Category<br>&bull; Batch Quantity & Unit<br>&bull; Availability Window<br>&bull; Upload Photographic Evidence', 60, 240, 260, 80, style_action_p)

    style_decision_p = 'rhombus;whiteSpace=wrap;html=1;fillColor=#E0F2FE;strokeColor=#0284C7;strokeWidth=2;fontColor=#0369A1;fontSize=11;fontStyle=1;shadow=1;'
    add_box('node_review', 'lane_provider', '5. Provider Review<br>& Confirmation<br>(Accept AI Tags?)', 90, 560, 200, 90, style_decision_p)

    # System Nodes
    style_decision_s = 'rhombus;whiteSpace=wrap;html=1;fillColor=#FEF3C7;strokeColor=#D97706;strokeWidth=2;fontColor=#B45309;fontSize=11;fontStyle=1;shadow=1;'
    add_box('node_val', 'lane_system', '3. Validate<br>Resource Data<br>(Schema Check)', 140, 235, 200, 90, style_decision_s)

    style_ai = 'rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#F5F3FF;strokeColor=#7C3AED;strokeWidth=2;fontColor=#5B21B6;fontSize=11;align=left;spacingLeft=12;shadow=1;'
    add_box('node_ai', 'lane_system', '<b>4. AI Classification Suggestion</b><br>&bull; <i>Google Gemini 1.5 Vision API</i><br>&bull; Multimodal Semantic Categorization<br>&bull; Confidence-Weighted Purity %<br>&bull; Projected Avoided Carbon (kg CO2e)', 90, 390, 300, 90, style_ai)

    style_pub = 'rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#ECFDF5;strokeColor=#059669;strokeWidth=2;fontColor=#065F46;fontSize=11;align=left;spacingLeft=12;shadow=1;'
    add_box('node_publish', 'lane_system', '<b>6. Listing Published (AVAILABLE)</b><br>&bull; Committed to Cloud Firestore<br>&bull; District Obfuscation for Coordinate Privacy<br>&bull; Streamed to Marketplace Feed Listeners', 90, 560, 300, 80, style_pub)

    add_box('node_admin_rev', 'lane_system', '8. Provider / Admin<br>Reviews Request<br>(Approve?)', 140, 775, 200, 90, style_decision_s)

    style_matched = 'rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#EFF6FF;strokeColor=#2563EB;strokeWidth=2;fontColor=#1E40AF;fontSize=11;align=left;spacingLeft=12;shadow=1;'
    add_box('node_matched', 'lane_system', '<b>9. Status Update: MATCHED</b><br>&bull; Atomic State Transition in Firestore<br>&bull; Exact Coordinates Revealed to Receiver<br>&bull; Stop Added to Pickup Trip Manifest<br>&bull; 2-Opt TSP Routing Engine Activated', 90, 940, 300, 95, style_matched)

    style_closure = 'rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#ECFDF5;strokeColor=#059669;strokeWidth=2;fontColor=#065F46;fontSize=11;align=left;spacingLeft=12;shadow=1;'
    add_box('node_closure', 'lane_system', '<b>10. Completion & Closure</b><br>&bull; Atomic Status -> COLLECTED / COMPLETED<br>&bull; Eco-Points & Badges Credited<br>&bull; Scope 3 ESG Savings Telemetry Recorded', 90, 1220, 300, 85, style_closure)

    style_end = 'ellipse;whiteSpace=wrap;html=1;fillColor=#DCFCE7;strokeColor=#16A34A;strokeWidth=2;fontColor=#15803D;fontStyle=1;fontSize=12;shadow=1;'
    add_box('node_end', 'lane_system', 'End: Lifecycle Closed', 150, 1370, 180, 45, style_end)

    # Receiver Nodes
    style_action_r = 'rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#16A34A;strokeWidth=1.5;fontColor=#0F172A;fontSize=11;align=left;spacingLeft=10;shadow=1;'
    add_box('node_discover', 'lane_receiver', '<b>7. Receiver Reviews & Matches</b><br>&bull; Smart Matches Feed Discovery<br>&bull; Explainable Score (S_match) Breakdown<br>&bull; Geospatial Proximity & Volume Parity', 60, 560, 260, 80, style_action_r)

    add_box('node_request', 'lane_receiver', '<b>Receiver Submits Request</b><br>&bull; targetResourceId & Proposed Time<br>&bull; resource_requests Record (PENDING)', 60, 680, 260, 65, style_action_r)

    add_box('node_dispatch', 'lane_receiver', '<b>Receiver Dispatches Vehicle</b><br>&bull; Pickup Trips Navigation View<br>&bull; TSP Distance-Minimized Route', 60, 945, 260, 75, style_action_r)

    add_box('node_mark_col', 'lane_receiver', '<b>Marks Stop COLLECTED</b><br>&bull; On-Site Material Verification<br>&bull; Digital Handover Confirmation', 60, 1090, 260, 65, style_action_r)

    # --- CONNECTORS ---
    # Start -> Auth
    add_connector('e_start_auth', 'node_start', 'node_auth')
    # Auth -> Create
    add_connector('e_auth_create', 'node_auth', 'node_create')
    # Create -> Validate
    add_connector('e_create_val', 'node_create', 'node_val')
    # Validate -> (Invalid loopback)
    add_connector('e_val_invalid', 'node_val', 'node_create', 'Invalid Data (Fix)', 
                  'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#DC2626;strokeWidth=1.8;endArrow=classic;fontColor=#DC2626;fontStyle=1;',
                  [(640, 235), (640, 180), (320, 180), (320, 240)])
    # Validate -> AI
    add_connector('e_val_ai', 'node_val', 'node_ai', 'Valid Schema',
                  'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#059669;strokeWidth=1.8;endArrow=classic;fontColor=#059669;fontStyle=1;')
    # AI -> Provider Review
    add_connector('e_ai_review', 'node_ai', 'node_review', 'AI Suggestions')
    # Provider Review -> (Manual Override)
    add_connector('e_rev_override', 'node_review', 'node_create', 'Manual Edit',
                  'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#D97706;strokeWidth=1.5;endArrow=classic;fontColor=#D97706;',
                  [(190, 560), (190, 480), (40, 480), (40, 280), (60, 280)])
    # Provider Review -> Publish
    add_connector('e_rev_pub', 'node_review', 'node_publish', 'Confirmed',
                  'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#059669;strokeWidth=1.8;endArrow=classic;fontColor=#059669;fontStyle=1;')
    # Publish -> Discover
    add_connector('e_pub_disc', 'node_publish', 'node_discover', 'Listed as AVAILABLE')
    # Discover -> Request
    add_connector('e_disc_req', 'node_discover', 'node_request')
    # Request -> Admin/Provider Review
    add_connector('e_req_admin', 'node_request', 'node_admin_rev', 'Submit Request (PENDING)')
    # Admin Review -> (Rejected loop back to publish)
    add_connector('e_admin_rej', 'node_admin_rev', 'node_publish', 'Rejected',
                  'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#DC2626;strokeWidth=1.5;endArrow=classic;fontColor=#DC2626;',
                  [(740, 820), (840, 820), (840, 600), (840, 600)])
    # Admin Review -> Matched
    add_connector('e_admin_app', 'node_admin_rev', 'node_matched', 'Approved',
                  'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#059669;strokeWidth=2;endArrow=classic;fontColor=#059669;fontStyle=1;')
    # Matched -> Dispatch
    add_connector('e_match_disp', 'node_matched', 'node_dispatch', 'Unlock Private Address')
    # Dispatch -> Mark Collected
    add_connector('e_disp_col', 'node_dispatch', 'node_mark_col')
    # Mark Collected -> Closure
    add_connector('e_col_close', 'node_mark_col', 'node_closure', 'Handover Done')
    # Closure -> End
    add_connector('e_close_end', 'node_closure', 'node_end')

    return diagram

# ==============================================================================
# 2. SYSTEM ARCHITECTURE XML BUILDER (Tab 2)
# ==============================================================================
def create_architecture_diagram():
    diagram = ET.Element('diagram', {
        'id': 'ArchitectureDiagram',
        'name': '3.1.1 Multi-Tier System Architecture'
    })
    model = ET.SubElement(diagram, 'mxGraphModel', {
        'dx': '1422', 'dy': '794', 'grid': '1', 'gridSize': '10',
        'page': '1', 'pageScale': '1', 'pageWidth': '1200', 'pageHeight': '800',
        'background': '#F8FAFC', 'shadow': '1'
    })
    root = ET.SubElement(model, 'root')
    ET.SubElement(root, 'mxCell', {'id': '0'})
    ET.SubElement(root, 'mxCell', {'id': '1', 'parent': '0'})

    # Title
    t = ET.SubElement(root, 'mxCell', {
        'id': 'arch_title',
        'value': '<h2 style="margin:0;color:#0F172A;">EcoLoop AI: Multi-Tier Cloud Architecture</h2>',
        'style': 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;shadow=1;align=center;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(t, 'mxGeometry', {'x': '40', 'y': '20', 'width': '1120', 'height': '50', 'as': 'geometry'})

    # Tier 1: Presentation
    tier1 = ET.SubElement(root, 'mxCell', {
        'id': 'tier_pres',
        'value': 'PRESENTATION TIER (React 18 + Vite + Tailwind CSS SPA)',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=30;fillColor=#E0F2FE;strokeColor=#0284C7;strokeWidth=1.8;fontStyle=1;fontColor=#0369A1;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(tier1, 'mxGeometry', {'x': '40', 'y': '90', 'width': '1120', 'height': '130', 'as': 'geometry'})

    # Modules in Tier 1
    m1_style = 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#0284C7;strokeWidth=1.2;fontColor=#0F172A;fontSize=11;shadow=1;'
    for idx, (m_id, m_title) in enumerate([
        ('m_auth', 'Auth & Dual-Role Switcher<br>(AuthChoice & Login)'),
        ('m_list', 'Resource Lifecycle Manager<br>(ListResourcePage)'),
        ('m_disc', 'Smart Matches & Discovery<br>(Explainable Cards)'),
        ('m_trip', 'Pickup Trips Planner<br>(Leaflet Map View)')
    ]):
        c = ET.SubElement(root, 'mxCell', {
            'id': m_id, 'value': m_title, 'style': m1_style, 'vertex': '1', 'parent': 'tier_pres'
        })
        ET.SubElement(c, 'mxGeometry', {'x': str(30 + idx * 270), 'y': '45', 'width': '240', 'height': '60', 'as': 'geometry'})

    # Tier 2: Services
    tier2 = ET.SubElement(root, 'mxCell', {
        'id': 'tier_serv',
        'value': 'BUSINESS LOGIC & ENGINE TIER (TypeScript Client & Edge Services)',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=30;fillColor=#DCFCE7;strokeColor=#16A34A;strokeWidth=1.8;fontStyle=1;fontColor=#15803D;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(tier2, 'mxGeometry', {'x': '40', 'y': '250', 'width': '1120', 'height': '130', 'as': 'geometry'})

    m2_style = 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#16A34A;strokeWidth=1.2;fontColor=#0F172A;fontSize=11;shadow=1;'
    for idx, (m_id, m_title) in enumerate([
        ('s_match', 'Explainable Matching Engine<br>w_i composite scoring'),
        ('s_tsp', '2-Opt TSP Route Optimizer<br>Haversine distance decay'),
        ('s_roles', 'Dual-Role RBAC Manager<br>Non-escalating auth context'),
        ('s_esg', 'ESG Carbon Telemetry<br>Avoided CO2e estimator')
    ]):
        c = ET.SubElement(root, 'mxCell', {
            'id': m_id, 'value': m_title, 'style': m2_style, 'vertex': '1', 'parent': 'tier_serv'
        })
        ET.SubElement(c, 'mxGeometry', {'x': str(30 + idx * 270), 'y': '45', 'width': '240', 'height': '60', 'as': 'geometry'})

    # Tier 3: Cloud Backend
    tier3 = ET.SubElement(root, 'mxCell', {
        'id': 'tier_cloud',
        'value': 'CLOUD INFRASTRUCTURE TIER (Google Cloud / Firebase Serverless)',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=30;fillColor=#FEF3C7;strokeColor=#D97706;strokeWidth=1.8;fontStyle=1;fontColor=#B45309;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(tier3, 'mxGeometry', {'x': '40', 'y': '410', 'width': '1120', 'height': '130', 'as': 'geometry'})

    m3_style = 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#D97706;strokeWidth=1.2;fontColor=#0F172A;fontSize=11;shadow=1;'
    for idx, (m_id, m_title) in enumerate([
        ('c_auth', 'Firebase Authentication<br>Email, OIDC, JWT Sessions'),
        ('c_store', 'Cloud Firestore (NoSQL)<br>Atomic Collections & Listeners'),
        ('c_rules', 'Security Rules Auditor<br>RBAC and Obfuscation Rules'),
        ('c_func', 'Cloud Functions (Node 20)<br>Async Triggers & Batch Updates')
    ]):
        c = ET.SubElement(root, 'mxCell', {
            'id': m_id, 'value': m_title, 'style': m3_style, 'vertex': '1', 'parent': 'tier_cloud'
        })
        ET.SubElement(c, 'mxGeometry', {'x': str(30 + idx * 270), 'y': '45', 'width': '240', 'height': '60', 'as': 'geometry'})

    # Tier 4: External Services
    tier4 = ET.SubElement(root, 'mxCell', {
        'id': 'tier_ext',
        'value': 'EXTERNAL AI & GIS SERVICES',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=30;fillColor=#F5F3FF;strokeColor=#7C3AED;strokeWidth=1.8;fontStyle=1;fontColor=#5B21B6;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(tier4, 'mxGeometry', {'x': '40', 'y': '570', 'width': '1120', 'height': '120', 'as': 'geometry'})

    m4_style = 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#7C3AED;strokeWidth=1.2;fontColor=#0F172A;fontSize=11;shadow=1;'
    for idx, (m_id, m_title) in enumerate([
        ('ext_gemini', 'Google Gemini 1.5 Vision API<br>Semantic scrap classification & purity analysis'),
        ('ext_ors', 'OpenRouteService / Map Matrix API<br>Supplementary road network topology & geocoding')
    ]):
        c = ET.SubElement(root, 'mxCell', {
            'id': m_id, 'value': m_title, 'style': m4_style, 'vertex': '1', 'parent': 'tier_ext'
        })
        ET.SubElement(c, 'mxGeometry', {'x': str(120 + idx * 480), 'y': '45', 'width': '400', 'height': '55', 'as': 'geometry'})

    return diagram

# ==============================================================================
# 3. AZURE DEVOPS MULTI-STAGE PIPELINE XML BUILDER (Tab 3)
# ==============================================================================
def create_azure_pipeline_diagram():
    diagram = ET.Element('diagram', {
        'id': 'PipelineDiagram',
        'name': '6.1 Azure DevOps Multi-Stage CI-CD Pipeline'
    })
    model = ET.SubElement(diagram, 'mxGraphModel', {
        'dx': '1422', 'dy': '794', 'grid': '1', 'gridSize': '10',
        'page': '1', 'pageScale': '1', 'pageWidth': '1200', 'pageHeight': '800',
        'background': '#F8FAFC', 'shadow': '1'
    })
    root = ET.SubElement(model, 'root')
    ET.SubElement(root, 'mxCell', {'id': '0'})
    ET.SubElement(root, 'mxCell', {'id': '1', 'parent': '0'})

    # Title
    t = ET.SubElement(root, 'mxCell', {
        'id': 'pip_title',
        'value': '<h2 style="margin:0;color:#0F172A;">Microsoft Azure DevOps: Multi-Stage CI/CD Deployment Architecture</h2>',
        'style': 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;shadow=1;align=center;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(t, 'mxGeometry', {'x': '40', 'y': '20', 'width': '1120', 'height': '50', 'as': 'geometry'})

    # Stage 1 Box: CI
    st1 = ET.SubElement(root, 'mxCell', {
        'id': 'stage_ci',
        'value': 'STAGE 1: CONTINUOUS INTEGRATION (CI - Build and Test)<br><span style="font-size:11px;font-weight:normal;">Agent: ubuntu-latest | Trigger: push to main</span>',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=40;fillColor=#EFF6FF;strokeColor=#2563EB;strokeWidth=2;fontStyle=1;fontColor=#1E3A8A;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(st1, 'mxGeometry', {'x': '60', 'y': '100', 'width': '460', 'height': '580', 'as': 'geometry'})

    ci_steps = [
        ("ci_1", "1. UseNode@1", "Installs Node.js 20.x runtime environment"),
        ("ci_2", "2. npm ci", "Deterministic dependency lockfile install"),
        ("ci_3", "3. npm run typecheck", "Static TypeScript check (tsc --noEmit)"),
        ("ci_4", "4. npm test", "Executes Vitest suite (9 tests passing)"),
        ("ci_5", "5. npm run build", "Vite production minification into dist/"),
        ("ci_6", "6. npm ci --prefix functions", "Cloud Functions dependencies install"),
        ("ci_7", "7. Functions build", "Compiles TypeScript backend functions"),
        ("ci_8", "8. PublishPipelineArtifact@1", "Uploads immutable build package (ecoloop-build)")
    ]

    for idx, (sid, s_name, s_desc) in enumerate(ci_steps):
        c = ET.SubElement(root, 'mxCell', {
            'id': sid,
            'value': f'<b>{s_name}</b><br><span style="font-size:10px;color:#475569;">{s_desc}</span>',
            'style': 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#93C5FD;strokeWidth=1.2;align=left;spacingLeft=10;shadow=1;',
            'vertex': '1', 'parent': 'stage_ci'
        })
        ET.SubElement(c, 'mxGeometry', {'x': '30', 'y': str(55 + idx * 62), 'width': '400', 'height': '50', 'as': 'geometry'})

    # Connector / Gate between stages
    gate = ET.SubElement(root, 'mxCell', {
        'id': 'rel_gate',
        'value': '<b>Artifact Pass</b><br>&bull; CI Tests 100%<br>&bull; Zero Errors<br>&bull; Approval Gate',
        'style': 'rhombus;whiteSpace=wrap;html=1;fillColor=#FEF3C7;strokeColor=#D97706;strokeWidth=2;fontColor=#B45309;fontSize=10;shadow=1;align=center;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(gate, 'mxGeometry', {'x': '540', 'y': '320', 'width': '120', 'height': '120', 'as': 'geometry'})

    # Stage 2 Box: CD
    st2 = ET.SubElement(root, 'mxCell', {
        'id': 'stage_cd',
        'value': 'STAGE 2: CONTINUOUS DEPLOYMENT (CD - Deploy to Production)<br><span style="font-size:11px;font-weight:normal;">Environment: EcoLoop-Production | Condition: succeeded()</span>',
        'style': 'swimlane;whiteSpace=wrap;html=1;startSize=40;fillColor=#ECFDF5;strokeColor=#059669;strokeWidth=2;fontStyle=1;fontColor=#064E3B;shadow=1;',
        'vertex': '1', 'parent': '1'
    })
    ET.SubElement(st2, 'mxGeometry', {'x': '680', 'y': '100', 'width': '460', 'height': '580', 'as': 'geometry'})

    cd_steps = [
        ("cd_1", "1. DownloadPipelineArtifact@2", "Fetches verified ecoloop-build package"),
        ("cd_2", "2. DownloadSecureFile@1", "Injects encrypted Firebase service account"),
        ("cd_3", "3. UseNode@1", "Ensures identical Node 20.x runtime"),
        ("cd_4", "4. Install Firebase CLI", "Installs firebase-tools deployment agent"),
        ("cd_5", "5. Credential Injection", "Exports GOOGLE_APPLICATION_CREDENTIALS"),
        ("cd_6", "6. Deploy Hosting CDN", "Deploys static SPA to Anycast edge CDN"),
        ("cd_7", "7. Deploy Security Rules", "Atomically updates firestore.rules"),
        ("cd_8", "8. Deploy Cloud Functions", "Deploys verified serverless backend triggers")
    ]

    for idx, (sid, s_name, s_desc) in enumerate(cd_steps):
        c = ET.SubElement(root, 'mxCell', {
            'id': sid,
            'value': f'<b>{s_name}</b><br><span style="font-size:10px;color:#475569;">{s_desc}</span>',
            'style': 'rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#6EE7B7;strokeWidth=1.2;align=left;spacingLeft=10;shadow=1;',
            'vertex': '1', 'parent': 'stage_cd'
        })
        ET.SubElement(c, 'mxGeometry', {'x': '30', 'y': str(55 + idx * 62), 'width': '400', 'height': '50', 'as': 'geometry'})

    # Connectors
    e1 = ET.SubElement(root, 'mxCell', {
        'id': 'e_ci_gate', 'value': '',
        'style': 'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#2563EB;strokeWidth=2;endArrow=classic;',
        'edge': '1', 'source': 'ci_8', 'target': 'rel_gate', 'parent': '1'
    })
    ET.SubElement(e1, 'mxGeometry', {'relative': '1', 'as': 'geometry'})

    e2 = ET.SubElement(root, 'mxCell', {
        'id': 'e_gate_cd', 'value': 'Approved',
        'style': 'edgeStyle=orthogonalEdgeStyle;rounded=1;strokeColor=#059669;strokeWidth=2;endArrow=classic;fontColor=#059669;fontStyle=1;',
        'edge': '1', 'source': 'rel_gate', 'target': 'cd_1', 'parent': '1'
    })
    ET.SubElement(e2, 'mxGeometry', {'relative': '1', 'as': 'geometry'})

    return diagram

# ==============================================================================
# MAIN EXPORT
# ==============================================================================
def export_drawio_files():
    print("Generating Draw.io XML Files...")
    
    # 1. Standalone Primary Workflow File
    mxfile_wf = ET.Element('mxfile', {'host': 'app.diagrams.net', 'agent': 'EcoLoop AI', 'version': '24.0.0'})
    mxfile_wf.append(create_workflow_diagram())
    xml_wf = prettify(mxfile_wf)

    wf_workspace = os.path.join(workspace_dir, "ECOLOOP_PRIMARY_WORKFLOW.drawio")
    wf_artifact = os.path.join(artifacts_dir, "ECOLOOP_PRIMARY_WORKFLOW.drawio")
    with open(wf_workspace, "w", encoding="utf-8") as f:
        f.write(xml_wf)
    with open(wf_artifact, "w", encoding="utf-8") as f:
        f.write(xml_wf)
    print(f"Generated Workflow Draw.io: {wf_workspace}")

    # 2. Combined Multi-Tab Project File (Workflow, Architecture, Azure CI/CD)
    mxfile_all = ET.Element('mxfile', {'host': 'app.diagrams.net', 'agent': 'EcoLoop AI', 'version': '24.0.0'})
    mxfile_all.append(create_workflow_diagram())
    mxfile_all.append(create_architecture_diagram())
    mxfile_all.append(create_azure_pipeline_diagram())
    xml_all = prettify(mxfile_all)

    all_workspace = os.path.join(workspace_dir, "ECOLOOP_AI_ALL_DIAGRAMS.drawio")
    all_artifact = os.path.join(artifacts_dir, "ECOLOOP_AI_ALL_DIAGRAMS.drawio")
    with open(all_workspace, "w", encoding="utf-8") as f:
        f.write(xml_all)
    with open(all_artifact, "w", encoding="utf-8") as f:
        f.write(xml_all)
    print(f"Generated All-Diagrams Draw.io: {all_workspace}")

if __name__ == "__main__":
    export_drawio_files()
