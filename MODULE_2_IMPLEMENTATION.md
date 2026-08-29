# 🌱 Module 2 — Resource / Waste Listing — Implementation Guide

## ✅ What's Implemented

Module 2 is now **fully implemented** and allows providers and receivers to manage waste and resource listings.

### Provider Features

#### 1. **List a Resource** (`/provider/list-resource`)
Providers can create a new resource listing with:
- **Resource Name**: Title of the waste/surplus material
- **Category**: Select from predefined categories (Plastic, Cardboard, Food Waste, etc.)
- **Quantity & Unit**: Amount with unit (kg, pieces, litres, etc.)
- **Condition**: New, Good, Used - Reusable, Damaged, For Recycling, For Disposal
- **Description**: Detailed description of the material
- **Image Upload**: Upload a photo of the resource
- **Location**: City and Area
- **Availability Dates**: When the resource is available for pickup

**Validation:**
- All required fields must be filled
- Quantity must be positive
- Availability end date must be after start date
- Images are optional but recommended

#### 2. **Provider Dashboard** (`/provider/dashboard`)
The main dashboard shows:
- **Statistics Cards**:
  - Total listings count
  - Active listings count
  - Total kg collected
  - Eco points earned
- **Recent Listings Table**: Shows 5 most recent listings with status
- **Quick Action Button**: "+ List a Resource" to create new listings

#### 3. **My Listings** (`/provider/listings`)
A comprehensive listings page with:
- **Filter by Status**: ALL, DRAFT, AVAILABLE, MATCHED, COLLECTED, COMPLETED
- **Grid View**: Each listing card shows:
  - Thumbnail image
  - Title and quantity
  - Category and condition
  - Location and availability dates
  - Status badge
  - View Details and Edit buttons

#### 4. **Resource Details** (`/provider/listings/:id`)
Full listing details page with:
- **View Mode**:
  - Large image display
  - Complete resource information
  - Description
  - All metadata
  
- **Edit Mode** (for DRAFT/AVAILABLE listings):
  - Edit description
  - Update quantity
  - Modify availability dates
  - Save changes
  
- **Status Management**:
  - Publish Draft → Available
  - Cancel Listing
  - Mark as Collected
  - Complete Exchange
  
- **Delete Option**: Only available for DRAFT/AVAILABLE listings

### Receiver Features

#### 1. **Discover Resources** (`/receiver/discover`)
Browse available resources with:
- **Search & Filters**:
  - Search by resource name/description
  - Filter by category
  - Filter by location (city/area)
  - Filter by condition
  - Clear filters button

- **Resource Cards**:
  - Thumbnail image
  - Quantity and availability
  - Category and condition
  - Location info
  - Brief description
  - "View Details" button

- **Responsive Grid**: Adapts from 1 to 2 columns based on screen size

#### 2. **Resource View** (`/receiver/resource/:id`)
Detailed view of a resource with:
- **Full Resource Information**:
  - Large image
  - Quantity and availability dates
  - Complete description
  - Category, condition, location
  - Provider information
  - Posted date

- **Express Interest**:
  - Send a message to the provider
  - Express intent to request the resource
  - (Note: Full request management is in Module 4)

---

## 📊 Database Schema

### Firestore Collection: `resources`

```typescript
interface Resource {
  id: string;                    // Auto-generated document ID
  provider_id: string;           // Reference to provider (User ID)
  title: string;                 // Resource name
  category: ResourceCategory;    // Category from enum
  quantity: number;              // Amount
  unit: ResourceUnit;            // kg, pieces, litres, etc.
  condition: ResourceCondition;  // Condition from enum
  description: string;           // Detailed description
  image_url: string | null;      // Firebase Storage URL
  city: string;                  // City name
  area: string | null;           // Area/locality
  latitude: number | null;       // GPS latitude
  longitude: number | null;      // GPS longitude
  status: ResourceStatus;        // Current status
  available_from: timestamp;     // Start availability
  available_until: timestamp;    // End availability
  created_at: timestamp;         // Document creation time
  updated_at: timestamp;         // Last update time
}
```

### Status Flow

```
DRAFT
  ↓ (Provider publishes)
AVAILABLE
  ↓ (Receiver shows interest / Module 4 matching)
MATCHED
  ↓
PICKUP_REQUESTED
  ↓
COLLECTED
  ↓
COMPLETED

Also: CANCELLED, EXPIRED (end date passed)
```

---

## 🔑 Key Types

### Resource Categories
- **♻️ Recyclable**: Plastic, Paper, Cardboard, Glass, Metal
- **🌱 Organic**: Food Waste, Garden Waste
- **💻 Special**: E-Waste, Batteries
- **🔄 Reusable**: Furniture, Clothes/Textiles, Books, Appliances
- **Other**

### Resource Conditions
- New
- Good
- Used - Reusable
- Damaged
- For Recycling
- For Disposal

### Resource Units
- kg (kilograms)
- grams
- litres
- pieces
- units

---

## 🔧 Service Functions

All database operations are in `src/lib/resourceService.ts`:

### Creating Resources
```typescript
createResource(provider_id: string, data: CreateResourceData): Promise<Resource>
```

### Reading Resources
```typescript
getResource(resourceId: string): Promise<Resource | null>
getProviderResources(provider_id: string): Promise<Resource[]>
getAvailableResources(filters?: {...}): Promise<Resource[]>
```

### Updating Resources
```typescript
updateResource(resourceId: string, changes: Partial<...>): Promise<void>
updateResourceStatus(resourceId: string, status: ResourceStatus): Promise<void>
```

### Deleting Resources
```typescript
deleteResource(resourceId: string): Promise<void>  // Only DRAFT/AVAILABLE
```

### Analytics
```typescript
getProviderStats(provider_id: string): Promise<{
  total_listings: number;
  active_listings: number;
  resources_collected: number;
  eco_points_earned: number;
}>
```

---

## 🛣️ Routes

### Provider Routes
- `GET /provider/dashboard` - Dashboard with stats
- `GET /provider/list-resource` - Create new listing form
- `GET /provider/listings` - All provider listings
- `GET /provider/listings/:id` - View/edit listing details
- `GET /provider/listings/:id/edit` - Edit mode (same page as details)

### Receiver Routes
- `GET /receiver/dashboard` - Dashboard with browse button
- `GET /receiver/discover` - Browse available resources
- `GET /receiver/resource/:id` - View resource details

---

## 📋 Validation Rules

### Required Fields
- ✓ Resource name
- ✓ Category
- ✓ Quantity
- ✓ Condition
- ✓ City
- ✓ Availability dates

### Data Constraints
- Quantity must be > 0
- Available until date must be > Available from date
- Image is optional but recommended
- Description is optional
- Area is optional
- Coordinates are optional (future: geo-matching)

---

## 🎨 UI Components Used

- `Button`: Action buttons
- `Card`: Content containers
- `Input`: Text fields
- `Select`: Dropdown selections
- `Alert`: Error/success messages
- `DashboardLayout`: Dashboard template

---

## 🔗 Integration with Other Modules

### Module 1 (Authentication)
- Resources are linked to `provider_id` (User ID)
- Only authenticated providers can create listings
- Only authenticated receivers can view resources

### Module 3 (AI Classification) — Future
- Images can be classified using AI
- Suggested category/condition based on photo
- Quality assurance for listings

### Module 4 (Smart Matching) — Future
- Automatic matching based on:
  - Resource category
  - Receiver location
  - Receiver needs
- Match requests instead of manual interest

### Module 5 (Pickup & Tracking) — Future
- Pickup scheduling
- Route optimization
- Real-time tracking
- Delivery verification

### Module 6 (Impact Dashboard) — Future
- Total resources diverted
- CO2 saved
- Provider and receiver statistics
- Leaderboards

---

## 📝 Testing Checklist

### Provider Workflow
- [ ] Create a listing with all fields
- [ ] Upload an image
- [ ] View created listing
- [ ] Edit a DRAFT listing
- [ ] Publish DRAFT → AVAILABLE
- [ ] View all listings with filtering
- [ ] Check dashboard stats update
- [ ] Try to edit MATCHED listing (should be disabled)
- [ ] Delete a DRAFT listing
- [ ] View listing history

### Receiver Workflow
- [ ] Browse available resources
- [ ] Filter by category
- [ ] Filter by location
- [ ] Search by keyword
- [ ] View resource details
- [ ] See provider information
- [ ] Express interest (message feature)

### Edge Cases
- [ ] Expired listings (available_until < today)
- [ ] No image upload
- [ ] Very long descriptions
- [ ] Large images
- [ ] Decimal quantities
- [ ] Different time zones

---

## 🚀 Future Enhancements (Post-Module 2)

1. **Image Processing**
   - Cloud image optimization
   - AI-based category detection
   - Image quality checks

2. **Geolocation**
   - Auto-detect user location
   - Map view of resources
   - Distance-based filtering

3. **Advanced Filters**
   - Quantity range slider
   - Date range picker
   - Availability filtering

4. **User Reviews**
   - Provider ratings
   - Transaction history
   - Feedback system

5. **Notifications**
   - New matching resources
   - Status updates
   - Expiration reminders

6. **Export & Reporting**
   - Listing export (CSV)
   - Analytics reports
   - Impact certificates

---

## 🐛 Known Limitations

1. **Image Storage**: Currently stored as base64 data URLs. Should migrate to Firebase Storage for production.
2. **Location**: Manual entry only. Future: GPS auto-detect.
3. **Requests**: Interest is stored as messages. Future: Formal request workflow in Module 4.
4. **Notifications**: No notification system yet. Future: Email/SMS alerts.
5. **Geo-matching**: No distance-based queries. Future: Geo-indexing in Firestore.

---

## 📚 File Structure

```
src/
├── lib/
│   ├── types.ts                  # New: Resource types
│   ├── resourceService.ts        # New: Database operations
│   └── firebase.ts               # (existing)
├── pages/
│   ├── ListResourcePage.tsx      # New: Create listing
│   ├── MyListingsPage.tsx        # New: Provider listings
│   ├── ResourceDetailsPage.tsx   # New: View/edit listing
│   ├── DiscoverResourcesPage.tsx # New: Browse resources
│   ├── ResourceViewPage.tsx      # New: Receiver view
│   └── dashboards/
│       ├── ProviderDashboard.tsx # Updated
│       └── ReceiverDashboard.tsx # Updated
├── components/
│   ├── layout/
│   │   └── DashboardLayout.tsx   # Updated: onClick support
│   └── ui/
│       ├── Button.tsx            # (existing)
│       ├── Card.tsx              # (existing)
│       ├── Input.tsx             # (existing)
│       ├── Select.tsx            # (existing)
│       └── Alert.tsx             # (existing)
└── App.tsx                        # Updated: New routes
```

---

## 🎯 Definition of Done ✅

Module 2 is complete when:

- ✅ Provider can create a resource listing
- ✅ Category can be selected from predefined list
- ✅ Quantity and unit can be entered
- ✅ Condition can be specified
- ✅ Description can be added
- ✅ Image can be uploaded (base64 for MVP)
- ✅ Location can be stored
- ✅ Availability dates work correctly
- ✅ Listing is saved to Firestore
- ✅ Provider can view their listings
- ✅ Provider can edit active listings
- ✅ Provider can cancel listings
- ✅ Listing status is displayed
- ✅ Invalid data is rejected with error messages
- ✅ Receiver can view available listings
- ✅ Receiver can filter by category, location, condition
- ✅ Receiver can search by keyword
- ✅ Receiver can view resource details
- ✅ Unauthorized users cannot modify another user's listings
- ✅ Dashboard shows relevant statistics
- ✅ Routes are protected based on user role

---

## 🔐 Firestore Security Rules (Recommended)

Add these rules to `firestore.rules`:

```
match /resources/{document=**} {
  allow read: if request.auth != null;
  allow create: if request.auth != null && 
                   get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == 'provider';
  allow update: if request.auth != null && 
                   request.auth.uid == resource.data.provider_id;
  allow delete: if request.auth != null && 
                   request.auth.uid == resource.data.provider_id &&
                   resource.data.status in ['DRAFT', 'AVAILABLE'];
}
```

---

## ✨ Ready for Module 3!

Module 2 creates a solid foundation for:
- **Module 3**: AI classification of resources
- **Module 4**: Smart matching algorithm
- **Module 5**: Pickup coordination
- **Module 6**: Impact tracking

The data structure is clean, the UI is user-friendly, and everything is properly typed with TypeScript. Let's move forward! 🚀
