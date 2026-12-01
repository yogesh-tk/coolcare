# CoolCare — AC Service Management System (MERN Stack)

CoolCare has been upgraded from a static HTML/CSS/Vanilla JavaScript application into a full-stack **MERN** (MongoDB, Express.js, React.js + Vite + Tailwind CSS, Node.js) AC Service Management System.

The original static files have been preserved in `legacy-static-backup/` for reference.

---

## 1. Project Structure

```text
coolcare/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── billController.js
│   │   ├── brandController.js
│   │   ├── complaintController.js
│   │   ├── customerController.js
│   │   ├── notificationController.js
│   │   ├── reviewController.js
│   │   └── workerController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimitMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── uploadMiddleware.js
│   ├── models/
│   │   ├── ACBrand.js
│   │   ├── ACModel.js
│   │   ├── Bill.js
│   │   ├── CatalogOption.js
│   │   ├── Complaint.js
│   │   ├── Notification.js
│   │   ├── OTPVerification.js
│   │   ├── Payment.js
│   │   ├── Review.js
│   │   ├── ServiceRequest.js
│   │   ├── User.js
│   │   └── WorkerProfile.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── billRoutes.js
│   │   ├── brandRoutes.js
│   │   ├── complaintRoutes.js
│   │   ├── customerRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── reviewRoutes.js
│   │   └── workerRoutes.js
│   ├── services/
│   │   ├── brevoService.js
│   │   ├── notificationService.js
│   │   ├── otpService.js
│   │   ├── pdfService.js
│   │   └── twilioService.js
│   ├── tests/
│   │   └── e2e.test.js
│   ├── utils/
│   │   ├── idGenerator.js
│   │   ├── sanitize.js
│   │   ├── seedAdmin.js
│   │   └── seedData.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── dashboards/
│   │   │   ├── AdminDashboard/
│   │   │   ├── CustomerDashboard/
│   │   │   └── WorkerDashboard/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── legacy-static-backup/
└── README.md
```

---

## 2. Installation

### Prerequisites
- Node.js 18+ and npm
- MongoDB (Local MongoDB Community Server or MongoDB Atlas)

### Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

## 3. Environment & Database Setup

### MongoDB Setup
1. **Local MongoDB**: Start `mongod` on port `27017` and use `MONGODB_URI=mongodb://127.0.0.1:27017/coolcare`.
2. **MongoDB Atlas**: Create a free M0 cluster, whitelist your IP, create a database user, and copy the SRV connection string into `MONGODB_URI`.

Copy `backend/.env.example` to `backend/.env`:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set strong values for `JWT_SECRET`, `MONGODB_URI`, and admin seed credentials.

### Brevo (Email OTP & Notifications) Setup
1. Sign up at [Brevo](https://www.brevo.com/) and verify a sender email address under **Senders & IP**.
2. Generate an API v3 key under **SMTP & API -> API Keys**.
3. Set `BREVO_API_KEY` and `BREVO_SENDER_EMAIL` in `backend/.env`.

### Twilio (Mobile SMS OTP) Setup
1. Create a [Twilio](https://www.twilio.com/) account and obtain a Twilio phone number.
2. Copy your **Account SID**, **Auth Token**, and **Twilio Phone Number** into `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER` in `backend/.env`.

---

## 4. Create the Initial Admin Account Securely

Public registration only creates **Customer** accounts. To create the initial Admin securely without hardcoding credentials in source code:

1. Set `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` (min 8 chars), `ADMIN_SEED_NAME`, and `ADMIN_SEED_MOBILE` in `backend/.env`.
2. Run:

```bash
cd backend
npm run seed:admin
npm run seed
```

(`npm run seed` populates the 15 AC brands, models, AC types, capacities, and service categories. `server.js` also automatically seeds missing catalog defaults on startup.)

---

## 5. Running the Application

### Start Backend (Port 5000)
```bash
cd backend
npm run dev
```

### Start Frontend (Port 5173)
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 6. Automated End-to-End Verification

Run the automated backend E2E suite (uses `mongodb-memory-server` to test all 9 workflows against MongoDB):

```bash
cd backend
npm run test:e2e
```

## Payment, GST Invoice and Live Notifications

### Razorpay sandbox/test mode
1. Create a Razorpay account and use **Test Mode** API keys.
2. Add `RAZORPAY_KEY_ID=rzp_test_...` and `RAZORPAY_KEY_SECRET=...` to `backend/.env`.
3. Never put the secret in any `VITE_` frontend variable. The backend creates orders and verifies Checkout HMAC signatures and captured payment status.
4. In customer invoice view choose **Razorpay (Card / UPI / Netbanking)**. Use the test payment methods/cards shown in Razorpay Test Mode documentation/dashboard.

5. In the Razorpay Dashboard Test Mode, configure webhook URL `https://YOUR_BACKEND_HOST/api/webhooks/razorpay`, subscribe to `payment.captured`, and copy its webhook secret into `RAZORPAY_WEBHOOK_SECRET`.

### GST invoice configuration
Set `BUSINESS_GSTIN` to the business's actual active GSTIN, plus `BUSINESS_LEGAL_NAME`, `BUSINESS_ADDRESS`, and `BUSINESS_STATE`. Admin/worker bill generation accepts customer GSTIN, place of supply, HSN/SAC, GST rate, and intra-state/inter-state tax selection. Intra-state tax is split into CGST/SGST; inter-state tax is IGST. The generated PDF contains GSTIN and tax breakup. Do not use placeholder GSTIN values for customer invoices. Confirm HSN/SAC and applicable tax rate with your accountant before issuing invoices; this software does not register the business or file returns with the GST portal.

### Socket.IO notifications
The backend authenticates Socket.IO connections with the same JWT used by REST APIs. Notification records remain persisted in MongoDB, then are pushed instantly to the recipient's private user room. Admins receive new complaint/payment alerts; assigned workers and customers receive assignment notifications. Configure `FRONTEND_URL` and `VITE_SOCKET_URL` for your deployed frontend/backend origins.

### Install updated dependencies
Run `npm install` inside both `backend` and `frontend` folders, then start the backend and frontend as usual.
