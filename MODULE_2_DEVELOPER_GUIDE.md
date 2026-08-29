# Module 2 Developer Quick Reference

## File Quick Links

### Database & Services
- **Types**: [`src/lib/types.ts`](src/lib/types.ts) - Resource, ResourceStatus, ResourceCategory enums
- **Service**: [`src/lib/resourceService.ts`](src/lib/resourceService.ts) - All Firestore CRUD operations

### Provider Pages
- **Dashboard**: [`src/pages/dashboards/ProviderDashboard.tsx`](src/pages/dashboards/ProviderDashboard.tsx)
- **Create Listing**: [`src/pages/ListResourcePage.tsx`](src/pages/ListResourcePage.tsx)
- **My Listings**: [`src/pages/MyListingsPage.tsx`](src/pages/MyListingsPage.tsx)
- **Resource Details**: [`src/pages/ResourceDetailsPage.tsx`](src/pages/ResourceDetailsPage.tsx)

### Receiver Pages
- **Dashboard**: [`src/pages/dashboards/ReceiverDashboard.tsx`](src/pages/dashboards/ReceiverDashboard.tsx)
- **Discover**: [`src/pages/DiscoverResourcesPage.tsx`](src/pages/DiscoverResourcesPage.tsx)
- **View Resource**: [`src/pages/ResourceViewPage.tsx`](src/pages/ResourceViewPage.tsx)

### Routing
- **App Router**: [`src/App.tsx`](src/App.tsx) - All routes defined here

---

## Common Tasks

### Add a New Status
1. Update `ResourceStatus` enum in `src/lib/types.ts`
2. Add case in `getStatusColor()` function in resource pages
3. Update status flow diagram in docs

### Add a New Category
1. Update `ResourceCategory` type in `src/lib/types.ts`
2. Add to `RESOURCE_CATEGORIES` array in `ListResourcePage.tsx` and `DiscoverResourcesPage.tsx`

### Add a New Unit
1. Update `ResourceUnit` type in `src/lib/types.ts`
2. Add to `RESOURCE_UNITS` array in `ListResourcePage.tsx`

### Add a Validation Rule
1. Edit `validateForm()` in `ListResourcePage.tsx`
2. Return error message
3. Update tests

### Change Image Storage
1. Modify `createResource()` in `resourceService.ts`
2. Upload to Firebase Storage instead of base64
3. Get download URL and save in resource document

### Add Filters
1. Add filter state in `DiscoverResourcesPage.tsx`
2. Add filter UI control
3. Update filter logic in `useEffect`
4. Add to Firestore query constraints

### Add Email Notifications
1. Create Cloud Function (Firebase)
2. Trigger on resource status changes
3. Send email to provider/receiver
4. Update status update function

---

## Key Hooks & Patterns

### Fetch Provider Resources
```typescript
const [resources, setResources] = useState<Resource[]>([]);

useEffect(() => {
  if (!user) return;
  
  getProviderResources(user.id).then(setResources);
}, [user]);
```

### Fetch Available Resources with Filters
```typescript
const [resources, setResources] = useState<Resource[]>([]);

useEffect(() => {
  getAvailableResources({ category, city, condition }).then(setResources);
}, [category, city, condition]);
```

### Create Resource
```typescript
const resource = await createResource(user.id, {
  title,
  category,
  quantity,
  unit,
  condition,
  description,
  image_url,
  city,
  area,
  available_from,
  available_until,
});
navigate(`/provider/listings/${resource.id}`);
```

### Update Resource Status
```typescript
await updateResourceStatus(resourceId, 'COLLECTED');
const updated = await getResource(resourceId);
setResource(updated);
```

---

## Database Operations

### Create
```typescript
await createResource(provider_id, resourceData)
```

### Read Single
```typescript
const resource = await getResource(resourceId)
```

### Read Multiple
```typescript
const resources = await getProviderResources(provider_id)
const available = await getAvailableResources({ category, city })
```

### Update
```typescript
await updateResource(resourceId, { quantity, description })
await updateResourceStatus(resourceId, 'MATCHED')
```

### Delete
```typescript
await deleteResource(resourceId)  // Throws error if not DRAFT/AVAILABLE
```

### Stats
```typescript
const stats = await getProviderStats(provider_id)
// { total_listings, active_listings, resources_collected, eco_points_earned }
```

---

## Common Errors & Fixes

### Error: "Cannot read property 'id' of null"
**Cause**: User not authenticated
**Fix**: Wrap in `useEffect` after checking `if (!user) return`

### Error: "Permission denied"
**Cause**: Security rules issue
**Fix**: Check Firestore rules in Firebase Console

### Error: "Resource not found"
**Cause**: Resource deleted or wrong ID
**Fix**: Add null check and redirect to listings

### Error: "Cannot delete resource with status"
**Cause**: Trying to delete non-DRAFT/AVAILABLE
**Fix**: Check status before delete button enable

### Error: "Available until date must be after available from date"
**Cause**: Date validation failed
**Fix**: Ensure fromDate < untilDate before submit

---

## Testing Tips

### Test Provider Flow
1. Create account, complete profile
2. Go to `/provider/dashboard`
3. Create listing with all fields
4. View in `/provider/listings`
5. Edit, change status, delete

### Test Receiver Flow
1. Create account, set role to receiver
2. Go to `/receiver/dashboard`
3. Click "Start Browsing"
4. Use filters and search
5. Click resource, view details

### Test Edge Cases
- Empty description
- Very long description
- No image upload
- Decimal quantities
- Same date for from/until
- Past dates
- Very large numbers

### Manual Database Check
1. Open Firebase Console
2. Go to Firestore
3. Check `resources` collection
4. Verify document structure
5. Check timestamps and status

---

## Performance Tips

### Lazy Load Images
```typescript
<img 
  loading="lazy" 
  src={resource.image_url} 
  alt={resource.title}
/>
```

### Batch Updates
```typescript
// Instead of multiple updateResource calls
const updates = { description, quantity, status };
await updateResource(id, updates);
```

### Limit Results
```typescript
const resources = await getProviderResources(user.id);
const recent = resources.slice(0, 5);  // For dashboard
```

### Cache Stats
```typescript
const [stats, setStats] = useState(null);
const [cacheTime, setCacheTime] = useState(null);

// Only refetch if cache > 5 minutes old
if (Date.now() - cacheTime > 5 * 60 * 1000) {
  fetchStats();
}
```

---

## Security Checklist

- ✅ Only providers can create listings (role check)
- ✅ Only owner can edit/delete (provider_id check)
- ✅ Only AVAILABLE listings shown to receivers
- ✅ Routes protected with `<ProtectedRoute>`
- ✅ All inputs validated before submission
- ✅ Timestamps use server time
- ✅ No sensitive data in URLs
- ✅ CORS handled by Firebase

---

## Firestore Rules Template

```firestore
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

## Deployment Checklist

Before going live:
- [ ] Update Firestore security rules
- [ ] Migrate images to Cloud Storage
- [ ] Set up Cloud Functions for notifications
- [ ] Enable email verification
- [ ] Set up error logging (Sentry, etc.)
- [ ] Configure rate limiting
- [ ] Add analytics tracking
- [ ] Test on production data
- [ ] Create backup strategy
- [ ] Document runbook

---

## Related Documentation

- **Full Guide**: [MODULE_2_IMPLEMENTATION.md](./MODULE_2_IMPLEMENTATION.md)
- **User Summary**: [MODULE_2_SUMMARY.md](./MODULE_2_SUMMARY.md)
- **Firebase Docs**: https://firebase.google.com/docs/firestore
- **React Router**: https://reactrouter.com/
- **React Hooks**: https://react.dev/reference/react

---

## Contact & Issues

For issues or questions:
1. Check error messages carefully
2. Review console logs
3. Verify Firestore rules
4. Check user authentication
5. Test with fresh data
6. Review security rules
7. Check network tab

---

**Happy coding! 🚀**
