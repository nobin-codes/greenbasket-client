# GreenBasket Client

GreenBasket is a smart grocery marketplace where customers can browse products, shop online, manage orders, and get grocery recommendations using an AI assistant.

## Features

- Responsive grocery marketplace
- Product browsing, search, and category filtering
- Customer authentication with Google sign-in
- Shopping cart and checkout
- Cash on Delivery and SSLCommerz payments
- Customer dashboard and order history
- Admin and store manager dashboards
- Gemini-powered AI Grocery Assistant

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Better Auth

## Getting Started

Install dependencies:

```bash
npm install
```

Create a `.env.local` file in the client root:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Production Build

```bash
npm run build
npm run start
```

## Live Application

https://greenbasket-client-pink.vercel.app/

## Backend Repository

https://github.com/nobin-codes/greenbasket-server

## Client Repository

https://github.com/nobin-codes/greenbasket-client
