import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches

out_dir = r"C:\Users\srish\.gemini\antigravity\brain\29d22584-dd21-41e9-a182-b964bebc611f\.user_uploaded\report_figures"
os.makedirs(out_dir, exist_ok=True)
fig_path = os.path.join(out_dir, "fig_3_1_2_primary_workflow.png")

# Create figure with high DPI
fig, ax = plt.subplots(figsize=(11, 14), dpi=300)
ax.set_xlim(0, 11)
ax.set_ylim(0, 15)
ax.axis('off')

# Title & Subtitle
ax.text(5.5, 14.5, "EcoLoop AI: Resource Listing and Redistribution Workflow", ha='center', va='center', fontsize=14, fontweight='bold', fontfamily='serif', color='#0F172A')
ax.text(5.5, 14.1, "Primary End-to-End Operational Lifecycle (Section 3.1.2)", ha='center', va='center', fontsize=10, fontstyle='italic', fontfamily='serif', color='#475569')

# Define swimlanes / columns
lanes = [
    ("Provider / User", 0.5, 3.5, "#F0F9FF", "#0284C7"),
    ("EcoLoop AI System / Engine", 3.8, 7.2, "#F8FAFC", "#475569"),
    ("Receiver / Reclaimer", 7.5, 10.5, "#F0FDF4", "#16A34A")
]

for lane_name, x1, x2, bg_col, border_col in lanes:
    # Lane background
    lane_rect = patches.FancyBboxPatch((x1, 0.4), x2 - x1, 13.3, boxstyle="round,pad=0.05", ec=border_col, fc=bg_col, lw=1.2, ls=':')
    ax.add_patch(lane_rect)
    # Lane Header
    hdr_rect = patches.FancyBboxPatch((x1 + 0.1, 13.2), x2 - x1 - 0.2, 0.45, boxstyle="round,pad=0.03", ec=border_col, fc=border_col, lw=1)
    ax.add_patch(hdr_rect)
    ax.text((x1 + x2)/2, 13.42, lane_name, ha='center', va='center', fontsize=10, fontweight='bold', fontfamily='serif', color='#FFFFFF')

# Helper function to draw rounded boxes
def draw_node(x, y, w, h, text, node_type="action", ec="#334155", fc="#FFFFFF", text_col="#0F172A"):
    if node_type == "start" or node_type == "end":
        patch = patches.FancyBboxPatch((x - w/2, y - h/2), w, h, boxstyle="round,pad=0.2", ec=ec, fc=fc, lw=1.5)
    elif node_type == "decision":
        # Draw diamond
        pts = [(x, y + h/2), (x + w/2, y), (x, y - h/2), (x - w/2, y)]
        patch = patches.Polygon(pts, closed=True, ec=ec, fc=fc, lw=1.5)
    else: # action / process
        patch = patches.FancyBboxPatch((x - w/2, y - h/2), w, h, boxstyle="round,pad=0.06", ec=ec, fc=fc, lw=1.3)
    ax.add_patch(patch)
    ax.text(x, y, text, ha='center', va='center', fontsize=8.5, fontfamily='serif', color=text_col, fontweight='bold' if node_type in ["start","end","decision"] else 'normal')

# Helper for arrows
def draw_arrow(x1, y1, x2, y2, label="", label_pos="right", color="#334155"):
    ax.annotate('', xy=(x2, y2), xytext=(x1, y1),
                arrowprops=dict(arrowstyle="-|>", color=color, lw=1.4, mutation_scale=12))
    if label:
        lx = (x1 + x2) / 2
        ly = (y1 + y2) / 2
        offset_x = 0.15 if label_pos == "right" else -0.15
        offset_y = 0.1 if label_pos == "top" else -0.1
        ha = "left" if label_pos == "right" else ("right" if label_pos == "left" else "center")
        ax.text(lx + offset_x, ly + offset_y, label, fontsize=7.5, fontweight='bold', fontfamily='serif', color=color, ha=ha, va='center')

# --- STEP 1: START / SIGN IN (System & User) ---
# Node 1: Start
draw_node(2.0, 12.5, 2.2, 0.45, "Start: User Access", node_type="start", ec="#0284C7", fc="#E0F2FE", text_col="#0369A1")
draw_node(2.0, 11.5, 2.6, 0.55, "1. Register / Sign In\n(Email & Firebase Auth)", ec="#0284C7", fc="#FFFFFF")
draw_arrow(2.0, 12.25, 2.0, 11.8)

# --- STEP 2: PROVIDER CREATES LISTING ---
draw_node(2.0, 10.3, 2.6, 0.6, "2. Provider Creates Listing\n(Title, Material, Qty, Photos)", ec="#0284C7", fc="#FFFFFF")
draw_arrow(2.0, 11.2, 2.0, 10.6)

# --- STEP 3: VALIDATE RESOURCE DATA (System) ---
draw_arrow(3.3, 10.3, 4.3, 10.3)
draw_node(5.5, 10.3, 2.2, 0.9, "3. Validate\nResource Data\n(Schema Check)", node_type="decision", ec="#D97706", fc="#FEF3C7", text_col="#B45309")

# Validation Fail Loop back to Provider
draw_arrow(5.5, 10.75, 5.5, 11.2)
ax.plot([5.5, 2.0], [11.2, 11.2], color="#DC2626", lw=1.2, ls="--")
draw_arrow(2.0, 11.2, 2.0, 10.65, label="Invalid (Fix Inputs)", label_pos="left", color="#DC2626")

# Validation Pass -> STEP 4: AI CLASSIFICATION
draw_arrow(5.5, 9.85, 5.5, 8.9, label="Valid", label_pos="right", color="#059669")
draw_node(5.5, 8.5, 2.8, 0.7, "4. AI Classification Suggestion\n(Google Gemini 1.5 Vision API)\n• Material Category & Purity %\n• Avoided Carbon (kg CO2e)", ec="#7C3AED", fc="#F5F3FF", text_col="#5B21B6")

# --- STEP 5: PROVIDER REVIEW / CORRECTION ---
draw_arrow(4.1, 8.5, 3.3, 8.5)
draw_node(2.0, 8.5, 2.4, 0.8, "5. Provider Review\n& Confirmation\n(Accept / Overwrite AI Tags)", node_type="decision", ec="#0284C7", fc="#E0F2FE", text_col="#0369A1")

# Provider correction loop or publish
draw_arrow(2.0, 8.1, 2.0, 7.1, label="Confirmed", label_pos="right", color="#059669")

# --- STEP 6: LISTING AVAILABLE TO RECEIVERS (Firestore State = AVAILABLE) ---
draw_node(5.5, 7.1, 2.8, 0.65, "6. Listing Published (AVAILABLE)\n(Stored in Cloud Firestore\nCoordinates Obfuscated)", ec="#059669", fc="#ECFDF5", text_col="#065F46")
draw_arrow(3.2, 7.1, 4.1, 7.1)

# Pass to Receiver side
draw_arrow(6.9, 7.1, 7.7, 7.1)

# --- STEP 7: RECEIVER REVIEWS / REQUESTS ---
draw_node(9.0, 7.1, 2.6, 0.7, "7. Receiver Reviews\n(Smart Matches & Discovery)\n• Explainable Match Score\n• Proximity & Batch Alignment", ec="#16A34A", fc="#FFFFFF")

draw_node(9.0, 5.8, 2.6, 0.6, "Receiver Submits Request\n(Atomic Request Creation\nStatus: PENDING)", ec="#16A34A", fc="#FFFFFF")
draw_arrow(9.0, 6.75, 9.0, 6.1)

# --- STEP 8: PROVIDER OR ADMIN REVIEWS ---
draw_arrow(7.7, 5.8, 6.6, 5.8)
draw_node(5.5, 5.8, 2.2, 0.9, "8. Provider / Admin\nReviews Request\n(Approve?)", node_type="decision", ec="#D97706", fc="#FEF3C7", text_col="#B45309")

# Rejection Branch
draw_arrow(5.5, 6.25, 5.5, 6.75, label="Rejected", label_pos="left", color="#DC2626")

# Approval Branch
draw_arrow(5.5, 5.35, 5.5, 4.3, label="Approved", label_pos="right", color="#059669")

# --- STEP 9: STATUS UPDATE & PICKUP LOGISTICS ---
draw_node(5.5, 3.8, 2.9, 0.85, "9. Status Update: MATCHED\n• Exact Coordinates Revealed\n• 2-Opt TSP Pickup Route Generated\n• Stop Scheduled on Pickup Trip", ec="#2563EB", fc="#EFF6FF", text_col="#1E40AF")

# Action by Receiver: Physical Collection
draw_arrow(6.95, 3.8, 7.7, 3.8)
draw_node(9.0, 3.8, 2.6, 0.7, "Receiver Dispatches\n& Collects Physical Resource\n(Vehicle Routing via TSP)", ec="#16A34A", fc="#FFFFFF")

draw_arrow(9.0, 3.45, 9.0, 2.4)
draw_node(9.0, 2.1, 2.6, 0.6, "Receiver Marks Stop Collected\n(Digital Proof & Verification)", ec="#16A34A", fc="#FFFFFF")

# --- STEP 10: COMPLETION / CLOSURE ---
draw_arrow(7.7, 2.1, 6.95, 2.1)
draw_node(5.5, 2.1, 2.8, 0.75, "10. Completion & Closure\n(Atomic Status -> COLLECTED)\n• Eco-Points Awarded\n• ESG Impact Metrics Recorded", ec="#059669", fc="#ECFDF5", text_col="#065F46")

# End Node
draw_arrow(5.5, 1.7, 5.5, 1.1)
draw_node(5.5, 0.9, 2.2, 0.45, "End: Lifecycle Closed", node_type="end", ec="#16A34A", fc="#DCFCE7", text_col="#15803D")

plt.tight_layout()
fig.savefig(fig_path, bbox_inches='tight')
plt.close(fig)
print("Workflow diagram generated successfully at:", fig_path)
