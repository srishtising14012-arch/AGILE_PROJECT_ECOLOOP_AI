import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np

out_dir = r"C:\Users\srish\.gemini\antigravity\brain\29d22584-dd21-41e9-a182-b964bebc611f\.user_uploaded\report_figures"
os.makedirs(out_dir, exist_ok=True)

# 1. Fig 3.1: System Architecture Diagram
fig, ax = plt.subplots(figsize=(10, 6), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 7)
ax.axis('off')

# Title
ax.text(5, 6.7, "EcoLoop AI: Multi-Tier System Architecture", ha='center', va='center', fontsize=14, fontweight='bold', fontfamily='serif')

# Tiers
tiers = [
    ("Presentation Tier (React 18 + Vite + Tailwind CSS)", 5.2, "#E0F2FE", [
        ("Authentication & Dual-Role Switcher", 1.8),
        ("Resource Discovery & Marketplace", 5.0),
        ("Route Optimizer & Map Visualizer", 8.2)
    ]),
    ("Business Logic & Services Tier (TypeScript Client Services)", 3.4, "#DCFCE7", [
        ("Explainable AI Matching Engine", 1.8),
        ("2-Opt TSP Route Optimizer", 5.0),
        ("Gamification & Impact Service", 8.2)
    ]),
    ("Backend Infrastructure & Cloud Tier (Firebase + GCP)", 1.6, "#FEF3C7", [
        ("Firebase Auth (Email / JWT)", 1.8),
        ("Cloud Firestore (NoSQL)", 5.0),
        ("Cloud Functions (Node.js 20)", 8.2)
    ]),
    ("External Services & Intelligence Tier", -0.2, "#F3E8FF", [
        ("Google Gemini 1.5 Vision API", 2.5),
        ("OpenRouteService / Map Matrix", 7.5)
    ])
]

for tier_name, y_base, bg_col, components in tiers:
    rect = patches.FancyBboxPatch((0.4, y_base), 9.2, 1.1, boxstyle="round,pad=0.1", ec="#475569", fc=bg_col, lw=1.5)
    ax.add_patch(rect)
    ax.text(0.6, y_base + 0.85, tier_name, fontsize=10, fontweight='bold', fontfamily='serif', color="#1E293B")
    
    for c_title, x_c in components:
        c_rect = patches.FancyBboxPatch((x_c - 1.3, y_base + 0.15), 2.6, 0.55, boxstyle="round,pad=0.05", ec="#64748B", fc="#FFFFFF", lw=1)
        ax.add_patch(c_rect)
        ax.text(x_c, y_base + 0.42, c_title, ha='center', va='center', fontsize=8, fontfamily='serif', color="#0F172A")

# Connectors
for x in [2.5, 5.0, 7.5]:
    ax.annotate('', xy=(x, 5.2), xytext=(x, 4.7), arrowprops=dict(arrowstyle="<->", color="#334155", lw=1.5))
    ax.annotate('', xy=(x, 3.4), xytext=(x, 2.9), arrowprops=dict(arrowstyle="<->", color="#334155", lw=1.5))

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_3_1_architecture.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 3.1 created.")

# 2. Fig 4.1: Agile Scrum Sprint Gantt Chart
fig, ax = plt.subplots(figsize=(10, 4.5), dpi=300)
sprints = [
    ("Sprint 1: Auth & Dual-Role RBAC", 0, 2, "#3B82F6"),
    ("Sprint 2: Resource Lifecycle & Discovery", 2, 4, "#10B981"),
    ("Sprint 3: AI Vision Classification", 4, 6, "#F59E0B"),
    ("Sprint 4: Explainable Matching & 2-Opt TSP", 6, 8, "#8B5CF6"),
    ("Sprint 5: Azure DevOps CI/CD & Security", 8, 10, "#EC4899")
]

y_pos = np.arange(len(sprints))
for idx, (sp_name, start_w, end_w, color) in enumerate(sprints):
    ax.barh(idx, end_w - start_w, left=start_w, height=0.5, align='center', color=color, alpha=0.85, edgecolor='#1E293B')
    ax.text(start_w + 0.2, idx, f"{sp_name} (W{start_w+1}-W{end_w})", va='center', fontsize=9, fontweight='bold', color='#FFFFFF', fontfamily='serif')

ax.set_yticks(y_pos)
ax.set_yticklabels([f"Sprint {i+1}" for i in range(5)], fontfamily='serif', fontsize=10)
ax.invert_yaxis()
ax.set_xlabel("Project Timeline (Weeks)", fontfamily='serif', fontsize=11, fontweight='bold')
ax.set_xlim(0, 11)
ax.set_xticks(range(0, 11))
ax.set_xticklabels([f"W{i}" for i in range(11)], fontfamily='serif')
ax.grid(axis='x', linestyle='--', alpha=0.6)
ax.set_title("EcoLoop AI: Agile Scrum Sprint Schedule & Milestones", fontfamily='serif', fontsize=13, fontweight='bold', pad=12)

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_4_1_gantt.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 4.1 created.")

# 3. Fig 5.1: Cost Analysis Comparison Chart
fig, ax = plt.subplots(figsize=(8, 4.5), dpi=300)
categories = ['Auth & Identity', 'Database Reads/Writes', 'Hosting & CDN', 'Cloud Functions', 'Total Infra Cost']
traditional_vms = [15.0, 45.0, 20.0, 30.0, 110.0]
ecoloop_serverless = [0.0, 0.0, 0.0, 0.0, 0.0] # Spark free tier tier-1 usage
ecoloop_scaled = [0.0, 1.25, 0.40, 0.60, 2.25]

x = np.arange(len(categories))
width = 0.25

ax.bar(x - width, traditional_vms, width, label='Dedicated Cloud VM (Standard)', color='#94A3B8', edgecolor='#334155')
ax.bar(x, ecoloop_serverless, width, label='EcoLoop AI (Firebase Spark Tier)', color='#10B981', edgecolor='#065F46')
ax.bar(x + width, ecoloop_scaled, width, label='EcoLoop AI (Blaze Tier - 10k users)', color='#3B82F6', edgecolor='#1E40AF')

ax.set_ylabel('Monthly Estimated Cost ($ USD)', fontfamily='serif', fontsize=10, fontweight='bold')
ax.set_title('Infrastructure TCO: Serverless Architecture vs Dedicated Hosting', fontfamily='serif', fontsize=12, fontweight='bold', pad=10)
ax.set_xticks(x)
ax.set_xticklabels(categories, fontfamily='serif', fontsize=9, rotation=15)
ax.legend(frameon=True, prop={'family': 'serif', 'size': 9})
ax.grid(axis='y', linestyle='--', alpha=0.5)

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_5_1_cost.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 5.1 created.")

# 4. Fig 6.1: Microsoft Azure DevOps Multi-Stage Pipeline Architecture
fig, ax = plt.subplots(figsize=(10, 5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 6)
ax.axis('off')

ax.text(5, 5.6, "Microsoft Azure DevOps: Multi-Stage CI/CD Pipeline Architecture", ha='center', va='center', fontsize=13, fontweight='bold', fontfamily='serif')

# Stage 1: CI
rect_ci = patches.FancyBboxPatch((0.5, 1.2), 4.2, 3.8, boxstyle="round,pad=0.1", ec="#2563EB", fc="#EFF6FF", lw=1.5)
ax.add_patch(rect_ci)
ax.text(2.6, 4.7, "Stage 1: CI - Build and Test\n(Agent: ubuntu-latest)", ha='center', va='center', fontsize=10, fontweight='bold', fontfamily='serif', color="#1E3A8A")

ci_steps = [
    "1. UseNode@1 (Node.js 20.x)",
    "2. npm ci (Clean install)",
    "3. npm run typecheck (tsc validation)",
    "4. npm test (Vitest unit tests)",
    "5. npm run build (Vite production bundle)",
    "6. PublishPipelineArtifact@1 (dist/)"
]
for i, step in enumerate(ci_steps):
    step_box = patches.FancyBboxPatch((0.8, 4.0 - i * 0.5), 3.6, 0.38, boxstyle="round,pad=0.03", ec="#93C5FD", fc="#FFFFFF")
    ax.add_patch(step_box)
    ax.text(1.0, 4.19 - i * 0.5, step, fontsize=8, fontfamily='serif', color="#1E293B")

# Arrow
ax.annotate('', xy=(5.3, 3.0), xytext=(4.7, 3.0), arrowprops=dict(arrowstyle="->", color="#1E293B", lw=2))
ax.text(5.0, 3.25, "Artifact\nPass", ha='center', va='center', fontsize=7, fontweight='bold', fontfamily='serif')

# Stage 2: CD
rect_cd = patches.FancyBboxPatch((5.3, 1.2), 4.2, 3.8, boxstyle="round,pad=0.1", ec="#059669", fc="#ECFDF5", lw=1.5)
ax.add_patch(rect_cd)
ax.text(7.4, 4.7, "Stage 2: CD - Deploy to Production\n(Environment: EcoLoop-Production)", ha='center', va='center', fontsize=10, fontweight='bold', fontfamily='serif', color="#064E3B")

cd_steps = [
    "1. DownloadPipelineArtifact@2",
    "2. DownloadSecureFile@1 (Service Account)",
    "3. Install Firebase CLI (firebase-tools)",
    "4. Inject GOOGLE_APPLICATION_CREDENTIALS",
    "5. Deploy Hosting & Cloud Functions",
    "6. Deploy Firestore Rules & Indexes"
]
for i, step in enumerate(cd_steps):
    step_box = patches.FancyBboxPatch((5.6, 4.0 - i * 0.5), 3.6, 0.38, boxstyle="round,pad=0.03", ec="#6EE7B7", fc="#FFFFFF")
    ax.add_patch(step_box)
    ax.text(5.8, 4.19 - i * 0.5, step, fontsize=8, fontfamily='serif', color="#1E293B")

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_6_1_azure_pipeline.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 6.1 created.")

# 5. Fig 3.2: UML Use Case Diagram
fig, ax = plt.subplots(figsize=(10, 6.5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 7.5)
ax.axis('off')

ax.text(5, 7.1, "EcoLoop AI: UML Use Case Diagram", ha='center', va='center', fontsize=13, fontweight='bold', fontfamily='serif')

# Boundary Box
sys_box = patches.FancyBboxPatch((2.2, 0.4), 5.6, 6.4, boxstyle="round,pad=0.08", ec="#334155", fc="#F8FAFC", lw=1.5, ls='--')
ax.add_patch(sys_box)
ax.text(5.0, 6.55, "EcoLoop AI Web System Boundary", ha='center', va='center', fontsize=10, fontweight='bold', fontfamily='serif', color="#334155")

# Actors
actors = [
    ("Resource\nProvider", 1.0, 5.0, "#0284C7"),
    ("Resource\nReceiver", 1.0, 2.2, "#16A34A"),
    ("System\nAdministrator", 9.0, 3.6, "#DC2626")
]
for act_name, x_a, y_a, col in actors:
    # Head & body representation
    circle = patches.Circle((x_a, y_a + 0.35), 0.22, ec=col, fc="#FFFFFF", lw=2)
    ax.add_patch(circle)
    ax.plot([x_a, x_a], [y_a + 0.13, y_a - 0.25], color=col, lw=2) # body
    ax.plot([x_a - 0.25, x_a + 0.25], [y_a, y_a], color=col, lw=2) # arms
    ax.plot([x_a, x_a - 0.2], [y_a - 0.25, y_a - 0.55], color=col, lw=2) # leg L
    ax.plot([x_a, x_a + 0.2], [y_a - 0.25, y_a - 0.55], color=col, lw=2) # leg R
    ax.text(x_a, y_a - 0.8, act_name, ha='center', va='top', fontsize=9, fontweight='bold', fontfamily='serif', color=col)

# Use Cases (Ovals)
use_cases = [
    ("UC1: Create & Manage Resource Listing", 5.0, 5.8, [1.0, 5.0]),
    ("UC2: Run AI Material Purity Scan", 5.0, 4.8, [1.0, 5.0]),
    ("UC3: Search & Discover Available Resources", 5.0, 3.8, [1.0, 2.2]),
    ("UC4: Explainable AI Matching Analysis", 5.0, 2.8, [1.0, 2.2]),
    ("UC5: 2-Opt Multi-Stop Pickup Planning", 5.0, 1.8, [1.0, 2.2]),
    ("UC6: System Audit & RBAC Governance", 5.0, 0.8, [9.0, 3.6])
]

for uc_name, x_u, y_u, (x_actor, y_actor) in use_cases:
    ellipse = patches.Ellipse((x_u, y_u), 3.8, 0.65, ec="#2563EB", fc="#EFF6FF", lw=1.2)
    ax.add_patch(ellipse)
    ax.text(x_u, y_u, uc_name, ha='center', va='center', fontsize=8, fontfamily='serif', color="#1E293B")
    ax.plot([x_actor + (0.3 if x_actor < 5 else -0.3), x_u - 1.9 if x_actor < 5 else x_u + 1.9], [y_actor, y_u], color="#94A3B8", lw=1.1)

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_3_2_usecase.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 3.2 created.")

# 6. Fig 3.3: UML Class Diagram
fig, ax = plt.subplots(figsize=(10, 6), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 6.5)
ax.axis('off')

ax.text(5, 6.2, "EcoLoop AI: UML Domain Class Diagram", ha='center', va='center', fontsize=13, fontweight='bold', fontfamily='serif')

classes = [
    ("Resource", 1.8, 3.6, 2.8, 2.2, [
        "+ id: string",
        "+ title: string",
        "+ category: CategoryEnum",
        "+ quantity: number",
        "+ status: ResourceStatus",
        "+ purityScore: number",
        "+ location: GeoPoint"
    ], [
        "+ publish(): void",
        "+ markMatched(): void",
        "+ markCollected(): void"
    ]),
    ("UserProfile", 6.8, 3.6, 2.8, 2.2, [
        "+ uid: string",
        "+ email: string",
        "+ roles: UserRole[]",
        "+ ecoPoints: number",
        "+ verified: boolean"
    ], [
        "+ enableDualRole(): void",
        "+ updatePreferences(): void",
        "+ awardPoints(pts): void"
    ]),
    ("PickupTrip", 1.8, 0.5, 2.8, 2.2, [
        "+ tripId: string",
        "+ receiverUid: string",
        "+ stops: TripStop[]",
        "+ totalDistanceKm: number",
        "+ status: TripStatus"
    ], [
        "+ optimize2Opt(): void",
        "+ markStopCollected(id): void",
        "+ exportRoute(): GeoJSON"
    ]),
    ("MatchResult", 6.8, 0.5, 2.8, 2.2, [
        "+ resourceId: string",
        "+ compositeScore: number",
        "+ distanceKm: number",
        "+ categoryMatch: boolean",
        "+ explanation: string[]"
    ], [
        "+ calculateScore(): number",
        "+ getExplainability(): string"
    ])
]

for c_name, x_b, y_b, w_b, h_b, attrs, methods in classes:
    # Outer box
    rect = patches.Rectangle((x_b, y_b), w_b, h_b, ec="#334155", fc="#FFFFFF", lw=1.5)
    ax.add_patch(rect)
    # Header box
    hdr = patches.Rectangle((x_b, y_b + h_b - 0.45), w_b, 0.45, ec="#334155", fc="#E2E8F0", lw=1.5)
    ax.add_patch(hdr)
    ax.text(x_b + w_b/2, y_b + h_b - 0.22, c_name, ha='center', va='center', fontsize=9, fontweight='bold', fontfamily='serif')
    
    # Attributes
    curr_y = y_b + h_b - 0.6
    for attr in attrs:
        ax.text(x_b + 0.1, curr_y, attr, fontsize=7.5, fontfamily='monospace', color="#0F172A")
        curr_y -= 0.22
    
    # Separator
    ax.plot([x_b, x_b + w_b], [y_b + 0.8, y_b + 0.8], color="#94A3B8", lw=1)
    
    # Methods
    curr_y = y_b + 0.6
    for meth in methods:
        ax.text(x_b + 0.1, curr_y, meth, fontsize=7.5, fontfamily='monospace', color="#0F172A")
        curr_y -= 0.22

# Connectors
ax.annotate('', xy=(4.6, 4.7), xytext=(6.8, 4.7), arrowprops=dict(arrowstyle="<->", color="#334155", lw=1.2))
ax.text(5.7, 4.85, "1 .. * owns", ha='center', fontsize=8, fontfamily='serif')

ax.annotate('', xy=(3.2, 3.6), xytext=(3.2, 2.7), arrowprops=dict(arrowstyle="->", color="#334155", lw=1.2))
ax.text(3.4, 3.15, "contains", fontsize=8, fontfamily='serif')

ax.annotate('', xy=(4.6, 1.6), xytext=(6.8, 1.6), arrowprops=dict(arrowstyle="->", color="#334155", lw=1.2, ls='--'))
ax.text(5.7, 1.8, "generates", ha='center', fontsize=8, fontfamily='serif')

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_3_3_class.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 3.3 created.")

# 7. Fig 3.4: UML Sequence Diagram
fig, ax = plt.subplots(figsize=(10, 6.5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 7)
ax.axis('off')

ax.text(5, 6.7, "EcoLoop AI: UML Sequence Diagram - Explainable Matching", ha='center', va='center', fontsize=13, fontweight='bold', fontfamily='serif')

lifelines = [
    ("Receiver\nClient", 1.2),
    ("React SPA\n(Client View)", 3.2),
    ("Matching\nService", 5.2),
    ("Cloud\nFirestore", 7.2),
    ("Gemini Vision\nAPI", 9.0)
]

for name, x in lifelines:
    box = patches.FancyBboxPatch((x - 0.7, 5.7), 1.4, 0.65, boxstyle="round,pad=0.05", ec="#334155", fc="#F1F5F9", lw=1.2)
    ax.add_patch(box)
    ax.text(x, 6.02, name, ha='center', va='center', fontsize=8, fontweight='bold', fontfamily='serif')
    ax.plot([x, x], [5.7, 0.5], color="#94A3B8", linestyle='--', lw=1)

# Sequence messages
messages = [
    (1.2, 3.2, 5.3, "1: click 'Smart Matches'", False),
    (3.2, 5.2, 4.7, "2: findMatches(receiverProfile)", False),
    (5.2, 7.2, 4.1, "3: query(AVAILABLE listings)", False),
    (7.2, 5.2, 3.5, "4: return Resource[] snapshot", True),
    (5.2, 9.0, 2.9, "5: verifyPurityFeatures(mediaUrl)", False),
    (9.0, 5.2, 2.3, "6: return {purity, tags, carbonEst}", True),
    (5.2, 3.2, 1.7, "7: computeCompositeScores() + explainability", True),
    (3.2, 1.2, 1.1, "8: render matched cards with score breakdown", True)
]

for x1, x2, y, msg, is_return in messages:
    ls = '--' if is_return else '-'
    col = "#0284C7" if not is_return else "#16A34A"
    ax.annotate('', xy=(x2, y), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color=col, linestyle=ls, lw=1.3))
    ax.text((x1 + x2)/2, y + 0.15, msg, ha='center', va='bottom', fontsize=7.5, fontfamily='serif', color="#0F172A")

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_3_4_sequence.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 3.4 created.")

# 8. Fig 3.5: UML Activity Diagram
fig, ax = plt.subplots(figsize=(10, 6.5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 7)
ax.axis('off')

ax.text(5, 6.7, "EcoLoop AI: UML Activity Diagram - Pickup Routing & Verification", ha='center', va='center', fontsize=13, fontweight='bold', fontfamily='serif')

# Start Node
start = patches.Circle((5, 6.1), 0.18, ec="#1E293B", fc="#1E293B")
ax.add_patch(start)

activities = [
    (5, 5.2, "Receiver Selects Accepted Listings for Trip"),
    (5, 4.2, "System Validates Verified Status & Coordinates"),
    (5, 3.2, "Execute 2-Opt TSP Heuristic Route Optimization"),
    (5, 2.2, "Receiver Dispatches to Physical Location"),
    (5, 1.2, "Mark Stop Collected (Atomic Firestore Batch Update)")
]

for x, y, act_text in activities:
    act_rect = patches.FancyBboxPatch((x - 2.8, y - 0.28), 5.6, 0.56, boxstyle="round,pad=0.1", ec="#2563EB", fc="#EFF6FF", lw=1.3)
    ax.add_patch(act_rect)
    ax.text(x, y, act_text, ha='center', va='center', fontsize=8.5, fontfamily='serif', color="#1E293B")

# Arrows
ax.annotate('', xy=(5, 5.5), xytext=(5, 5.9), arrowprops=dict(arrowstyle="->", color="#1E293B", lw=1.3))
ax.annotate('', xy=(5, 4.5), xytext=(5, 4.9), arrowprops=dict(arrowstyle="->", color="#1E293B", lw=1.3))
ax.annotate('', xy=(5, 3.5), xytext=(5, 3.9), arrowprops=dict(arrowstyle="->", color="#1E293B", lw=1.3))
ax.annotate('', xy=(5, 2.5), xytext=(5, 2.9), arrowprops=dict(arrowstyle="->", color="#1E293B", lw=1.3))
ax.annotate('', xy=(5, 1.5), xytext=(5, 1.9), arrowprops=dict(arrowstyle="->", color="#1E293B", lw=1.3))

# End Node
end_outer = patches.Circle((5, 0.4), 0.22, ec="#16A34A", fc="#FFFFFF", lw=1.5)
end_inner = patches.Circle((5, 0.4), 0.14, ec="#16A34A", fc="#16A34A")
ax.add_patch(end_outer)
ax.add_patch(end_inner)
ax.annotate('', xy=(5, 0.65), xytext=(5, 0.9), arrowprops=dict(arrowstyle="->", color="#1E293B", lw=1.3))

plt.tight_layout()
fig.savefig(os.path.join(out_dir, "fig_3_5_activity.png"), bbox_inches='tight')
plt.close(fig)
print("Fig 3.5 created.")
