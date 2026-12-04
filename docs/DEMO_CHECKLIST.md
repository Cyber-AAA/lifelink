# LifeLink Demo Checklist

## 1. Before the demo

Open two terminals.

**Terminal 1 — Backend:**
```
cd C:\projects\lifelink\backend
npm run dev
```
Backend runs on port 5001. Verify:
```
GET http://localhost:5001/api/health
```
Expect status ok.

**Terminal 2 — Admin:**
```
cd C:\projects\lifelink\admin
npm run dev
```
Admin runs at http://localhost:5173.

**admin/.env:** copy `admin/.env.example` to `admin/.env` and set:
```
VITE_API_URL=http://localhost:5001/api
```

> Not verified: without `DATABASE_URL` the backend runs in Mock Memory Fallback (health shows `connected=false`); data may reset on backend restart.

## 2. Admin page table

| Page | Data source | Status |
|------|-------------|--------|
| Dashboard | Real backend | Implemented |
| Requests | Real backend | Implemented |
| Hospitals | Real backend | Implemented |
| Stock | Real backend | Implemented |
| Camps | Real backend | Implemented |
| Donors | Real backend | Implemented |
| Reports | Calculated client-side from fetched data | Implemented |
| Verification | Mock data ("Demo data" banner) | Partial |
| Users | Mock data ("Demo data" banner) | Partial |
| Fraud Flags | Mock data ("Demo data" banner) | Partial |

Verification, Users, and Fraud Flags have no backend endpoints yet (see `docs/ADMIN_API_REQUEST.md`, GitHub Issue #21).

## 3. Suggested demo order

1. Open http://localhost:5173 in the browser.
2. Confirm `GET http://localhost:5001/api/health` returns ok.
3. Dashboard: show real counts from the backend.
4. Requests: list active blood requests.
5. Hospitals: list verified hospitals.
6. Stock: view blood unit inventory.
7. Camps: view upcoming donation drives.
8. Donors: view the P2P donors directory.
9. Reports: view charts calculated client-side from fetched data.
10. Verification / Users / Fraud Flags: open these last — state clearly they show demo data only; no backend endpoints exist yet.

## 4. Known limitations

- Admin login is Planned and blocked by GitHub Issue #7: `supabase-sync` does not verify the Supabase token (still open). Admin dashboard has no login/auth.
- Admin dashboard calls only public endpoints.
- `ml-service` has no code; forecasting and fraud detection are Planned.
- Email login/register on mobile is mock.
- QR scan in mobile is Partial.

## 5. Quick troubleshooting

| Problem | Action |
|---------|--------|
| Page empty | Check backend is running and `GET http://localhost:5001/api/health` returns ok. |
| CORS or network error | Check `VITE_API_URL=http://localhost:5001/api` in `admin/.env`. |
| Port in use | Stop the old process using the port. |
