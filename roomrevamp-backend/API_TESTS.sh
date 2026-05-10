# ═══════════════════════════════════════════════════════════════════════════════
# RoomRevamp AI — API Testing Reference
# Base URL: http://localhost:5000
# ═══════════════════════════════════════════════════════════════════════════════

BASE=http://localhost:5000/api

# ──────────────────────────────────────────────────────────────────────────────
# 0. HEALTH CHECK
# ──────────────────────────────────────────────────────────────────────────────
curl http://localhost:5000/api/health


# ──────────────────────────────────────────────────────────────────────────────
# 1. AUTH — REGISTER
# ──────────────────────────────────────────────────────────────────────────────
curl -X POST $BASE/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Test User",
    "email": "test@example.com",
    "password": "Test@12345",
    "role": "homeowner"
  }'

# Expected: 201 { success, token, user }


# ──────────────────────────────────────────────────────────────────────────────
# 2. AUTH — LOGIN  (save token for subsequent requests)
# ──────────────────────────────────────────────────────────────────────────────
TOKEN=$(curl -s -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"saboor@roomrevamp.com","password":"User@12345"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

echo "Token: $TOKEN"

# Or for Admin:
ADMIN_TOKEN=$(curl -s -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@roomrevamp.com","password":"Admin@12345"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")


# ──────────────────────────────────────────────────────────────────────────────
# 3. AUTH — GET CURRENT USER
# ──────────────────────────────────────────────────────────────────────────────
curl $BASE/auth/me \
  -H "Authorization: Bearer $TOKEN"

# Expected: 200 { success, user }


# ──────────────────────────────────────────────────────────────────────────────
# 4. AUTH — UPDATE PROFILE
# ──────────────────────────────────────────────────────────────────────────────
curl -X PUT $BASE/auth/me \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"currency":"PKR","stylePreferences":["scandinavian","modern"]}'


# ──────────────────────────────────────────────────────────────────────────────
# 5. AUTH — LOGOUT
# ──────────────────────────────────────────────────────────────────────────────
curl -X POST $BASE/auth/logout \
  -H "Authorization: Bearer $TOKEN"


# ══════════════════════════════════════════════════════════════════════════════
# MODULE 1 — IMAGE CAPTURE & ANALYSIS (M1)
# ══════════════════════════════════════════════════════════════════════════════

# ──────────────────────────────────────────────────────────────────────────────
# 6. ROOMS — UPLOAD ROOM IMAGE
# ──────────────────────────────────────────────────────────────────────────────
# Replace /path/to/room.jpg with a real image path
curl -X POST $BASE/rooms/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@/path/to/room.jpg" \
  -F "title=My Living Room" \
  -F "captureMethod=upload"

# Expected: 201 { success, room: { _id, imageUrl, analysisStatus:"pending", ... } }
# Save the room _id:
ROOM_ID="<paste _id from response here>"


# ──────────────────────────────────────────────────────────────────────────────
# 7. ROOMS — TRIGGER AI ANALYSIS
# ──────────────────────────────────────────────────────────────────────────────
curl -X POST $BASE/rooms/$ROOM_ID/analyze \
  -H "Authorization: Bearer $TOKEN"

# Expected: 200 {
#   success, room: { analysisStatus:"completed", dimensions, detectedObjects, ... },
#   analysis: { accuracy, dimensions, detectedObjects, layoutMapJson, styleDetected, ... }
# }


# ──────────────────────────────────────────────────────────────────────────────
# 8. ROOMS — FETCH ANALYSIS RESULTS
# ──────────────────────────────────────────────────────────────────────────────
curl $BASE/rooms/$ROOM_ID/analysis \
  -H "Authorization: Bearer $TOKEN"


# ──────────────────────────────────────────────────────────────────────────────
# 9. ROOMS — LIST MY ROOMS  (paginated)
# ──────────────────────────────────────────────────────────────────────────────
curl "$BASE/rooms?page=1&limit=10&status=completed" \
  -H "Authorization: Bearer $TOKEN"


# ──────────────────────────────────────────────────────────────────────────────
# 10. ROOMS — GET SINGLE ROOM
# ──────────────────────────────────────────────────────────────────────────────
curl $BASE/rooms/$ROOM_ID \
  -H "Authorization: Bearer $TOKEN"


# ──────────────────────────────────────────────────────────────────────────────
# 11. ROOMS — DELETE ROOM
# ──────────────────────────────────────────────────────────────────────────────
curl -X DELETE $BASE/rooms/$ROOM_ID \
  -H "Authorization: Bearer $TOKEN"


# ══════════════════════════════════════════════════════════════════════════════
# MODULE 3 — DESIGN COMPONENT LIBRARY (M3)
# ══════════════════════════════════════════════════════════════════════════════

# ──────────────────────────────────────────────────────────────────────────────
# 12. FURNITURE — BROWSE ALL  (no auth required)
# ──────────────────────────────────────────────────────────────────────────────
curl "$BASE/furniture?page=1&limit=12"


# ──────────────────────────────────────────────────────────────────────────────
# 13. FURNITURE — FILTER BY CATEGORY & STYLE
# ──────────────────────────────────────────────────────────────────────────────
curl "$BASE/furniture?category=sofa&style=scandinavian&page=1&limit=6"


# ──────────────────────────────────────────────────────────────────────────────
# 14. FURNITURE — PRICE RANGE FILTER
# ──────────────────────────────────────────────────────────────────────────────
curl "$BASE/furniture?minPrice=100&maxPrice=500&sortBy=price&order=asc"


# ──────────────────────────────────────────────────────────────────────────────
# 15. FURNITURE — TEXT SEARCH
# ──────────────────────────────────────────────────────────────────────────────
curl "$BASE/furniture?search=walnut%20sofa"


# ──────────────────────────────────────────────────────────────────────────────
# 16. FURNITURE — FEATURED ITEMS
# ──────────────────────────────────────────────────────────────────────────────
curl "$BASE/furniture?featured=true"


# ──────────────────────────────────────────────────────────────────────────────
# 17. FURNITURE — GET FILTER OPTIONS (categories, styles, brands, price range)
# ──────────────────────────────────────────────────────────────────────────────
curl $BASE/furniture/filters/options


# ──────────────────────────────────────────────────────────────────────────────
# 18. FURNITURE — GET SINGLE ITEM DETAIL
# ──────────────────────────────────────────────────────────────────────────────
FURNITURE_ID="<paste furniture _id from list response>"
curl $BASE/furniture/$FURNITURE_ID


# ──────────────────────────────────────────────────────────────────────────────
# 19. FURNITURE — ADD TO WISHLIST  (auth required)
# ──────────────────────────────────────────────────────────────────────────────
curl -X POST $BASE/furniture/$FURNITURE_ID/wishlist \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notes":"Great for my living room"}'

# Call again on same item to REMOVE from wishlist (toggle)


# ──────────────────────────────────────────────────────────────────────────────
# 20. FURNITURE — VIEW MY WISHLIST
# ──────────────────────────────────────────────────────────────────────────────
curl "$BASE/furniture/wishlist/my?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"


# ──────────────────────────────────────────────────────────────────────────────
# 21. FURNITURE — CREATE NEW ITEM  (admin only)
# ──────────────────────────────────────────────────────────────────────────────
curl -X POST $BASE/furniture \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "image=@/path/to/product.jpg" \
  -F "name=Linen Accent Chair" \
  -F "description=Comfortable accent chair with natural linen fabric." \
  -F "category=chair" \
  -F "style=modern" \
  -F "brand=Zara Home" \
  -F "price=349" \
  -F "currency=USD" \
  -F "inStock=true" \
  -F 'dimensions={"width":75,"depth":78,"height":85,"unit":"cm"}' \
  -F 'tags=["chair","linen","accent","modern"]' \
  -F 'colorVariants=[{"name":"Linen Natural","hex":"#C9B99A"}]'


# ──────────────────────────────────────────────────────────────────────────────
# 22. FURNITURE — UPDATE ITEM  (admin only)
# ──────────────────────────────────────────────────────────────────────────────
curl -X PUT $BASE/furniture/$FURNITURE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"price":379,"inStock":true}'


# ──────────────────────────────────────────────────────────────────────────────
# 23. FURNITURE — DELETE ITEM  (admin only)
# ──────────────────────────────────────────────────────────────────────────────
curl -X DELETE $BASE/furniture/$FURNITURE_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN"


# ──────────────────────────────────────────────────────────────────────────────
# 24. VALIDATION ERROR EXAMPLE  (400 response)
# ──────────────────────────────────────────────────────────────────────────────
curl -X POST $BASE/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"not-an-email","password":"short"}'

# Expected: 422 { success:false, message:"Validation failed.", errors:[...] }


# ──────────────────────────────────────────────────────────────────────────────
# 25. UNAUTHORIZED ACCESS EXAMPLE  (401 response)
# ──────────────────────────────────────────────────────────────────────────────
curl $BASE/rooms \
  -H "Authorization: Bearer invalidtoken123"

# Expected: 401 { success:false, message:"Invalid token." }
