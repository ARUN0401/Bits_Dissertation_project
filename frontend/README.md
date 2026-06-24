# ShopAI Frontend — Next.js 14

## Structure

```
frontend/src/
├── app/
│   ├── page.tsx              # Homepage with hero + product sections
│   ├── products/
│   │   ├── page.tsx          # Product listing with filters
│   │   └── [id]/page.tsx     # Product detail + AI insights
│   ├── search/page.tsx       # AI semantic search results
│   ├── cart/page.tsx         # Shopping cart
│   ├── admin/page.tsx        # Admin analytics dashboard
│   └── auth/
│       ├── login/page.tsx
│       └── register/page.tsx
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx        # Top nav with AI search bar
│   │   ├── Footer.tsx
│   │   └── Providers.tsx     # React Query + Toast provider
│   ├── products/
│   │   └── ProductCard.tsx   # Animated product card with AI reason
│   ├── chat/
│   │   └── AIChat.tsx        # Floating AI chat assistant
│   └── ui/
│       └── SkeletonCard.tsx  # Loading skeleton components
├── lib/
│   └── api.ts                # Axios API client + all endpoints
├── store/
│   ├── authStore.ts          # Zustand auth state
│   └── cartStore.ts          # Zustand cart state
└── types/
    └── index.ts              # TypeScript interfaces
```

## Setup

```bash
npm install --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Key Features

- **Amazon-like homepage** with hero carousel, featured/trending sections
- **AI Search** — agent pipeline visualization while searching
- **Product Detail** — dynamic pricing AI insight, similar products
- **AI Chat** — floating assistant with product recommendations
- **Admin Dashboard** — Recharts analytics with KPI cards
- **Dark/Light mode** — persisted in localStorage
- **JWT Auth** — demo login buttons for quick showcase
- **Framer Motion** — smooth animations throughout

## Environment

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```
