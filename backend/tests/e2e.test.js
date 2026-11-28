process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_coolcare_2026_very_secure';
process.env.JWT_EXPIRES_IN = '1d';

const assert = require('assert');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { app } = require('../server');
const { seedCatalogData } = require('../utils/seedData');
const User = require('../models/User');

let mongod;
let server;
let baseUrl;

const req = async (path, { method = 'GET', token, body, isFormData = false } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, buffer: buf };
  }
  const data = await res.json();
  return { status: res.status, data };
};

const runTests = async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedCatalogData();

  // Seed admin user
  await User.create({
    fullName: 'CoolCare Admin',
    email: 'admin@coolcare.com',
    mobile: '9999999999',
    password: 'AdminPassword!1',
    role: 'admin',
    address: 'Madurai HQ',
    isVerified: true,
    isActive: true
  });

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });

  console.log('Running CoolCare E2E tests against MongoDB...');

  // TEST 1: Customer Registration & OTP
  const initReg = await req('/auth/register/initiate', {
    method: 'POST',
    body: {
      fullName: 'Priya Sharma',
      email: 'priya@example.com',
      mobile: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
      address: '12, KK Nagar, Madurai',
      channel: 'email'
    }
  });
  assert.strictEqual(initReg.status, 200);
  const otpCode = initReg.data.data.devOtpPreview;
  assert.ok(otpCode && otpCode.length === 6, 'OTP preview should be generated in test mode');

  const verifyReg = await req('/auth/register/verify-otp', {
    method: 'POST',
    body: { identifier: 'priya@example.com', otp: otpCode }
  });
  assert.strictEqual(verifyReg.status, 201);
  assert.strictEqual(verifyReg.data.data.user.role, 'customer');

  // Register second customer for ownership isolation test
  const initReg2 = await req('/auth/register/initiate', {
    method: 'POST',
    body: {
      fullName: 'Other User',
      email: 'other@example.com',
      mobile: '9876543211',
      password: 'Password123',
      confirmPassword: 'Password123',
      address: '44 Anna Nagar',
      channel: 'sms'
    }
  });
  const verifyReg2 = await req('/auth/register/verify-otp', {
    method: 'POST',
    body: { identifier: '9876543211', otp: initReg2.data.data.devOtpPreview }
  });
  assert.strictEqual(verifyReg2.status, 201);
  console.log('PASS: TEST 1 - Customer Registration & Email/SMS OTP');

  // TEST 2: Unified Login + Role Detection + 5-Attempt Lockout
  for (let i = 0; i < 4; i += 1) {
    const bad = await req('/auth/login', {
      method: 'POST',
      body: { identifier: 'priya@example.com', password: 'WrongPassword' }
    });
    assert.strictEqual(bad.status, 401);
  }
  const fifthBad = await req('/auth/login', {
    method: 'POST',
    body: { identifier: 'priya@example.com', password: 'WrongPassword' }
  });
  assert.strictEqual(fifthBad.status, 423);
  assert.strictEqual(
    fifthBad.data.message,
    'Too many failed login attempts. Please try again after 15 minutes.'
  );

  // Admin login via same login endpoint (no role param)
  const adminLogin = await req('/auth/login', {
    method: 'POST',
    body: { identifier: 'admin@coolcare.com', password: 'AdminPassword!1' }
  });
  assert.strictEqual(adminLogin.status, 200);
  assert.strictEqual(adminLogin.data.data.user.role, 'admin');
  const adminToken = adminLogin.data.data.token;

  // Login second customer (not locked) & also unlock priya via DB reset to test full workflow
  await User.updateOne({ email: 'priya@example.com' }, { failedLoginAttempts: 0, lockUntil: null });
  const custLogin = await req('/auth/login', {
    method: 'POST',
    body: { identifier: '9876543210', password: 'Password123' }
  });
  assert.strictEqual(custLogin.status, 200);
  assert.strictEqual(custLogin.data.data.user.role, 'customer');
  const custToken = custLogin.data.data.token;

  const otherLogin = await req('/auth/login', {
    method: 'POST',
    body: { identifier: 'other@example.com', password: 'Password123' }
  });
  const otherToken = otherLogin.data.data.token;
  console.log('PASS: TEST 2 - Unified Login, Role Detection & 5-Attempt 15-Min Lockout');

  // Admin creates a worker
  const createWorker = await req('/admin/workers', {
    method: 'POST',
    token: adminToken,
    body: {
      fullName: 'Ravi Shankar',
      email: 'ravi.worker@coolcare.com',
      mobile: '9123456780',
      address: 'Madurai South',
      specialization: 'Split & Inverter AC',
      experience: 5,
      password: 'WorkerPassword1'
    }
  });
  assert.strictEqual(createWorker.status, 201);
  const workerId = createWorker.data.data._id;

  // Worker login via same login page
  const workerLogin = await req('/auth/login', {
    method: 'POST',
    body: { identifier: 'ravi.worker@coolcare.com', password: 'WorkerPassword1' }
  });
  assert.strictEqual(workerLogin.status, 200);
  assert.strictEqual(workerLogin.data.data.user.role, 'worker');
  const workerToken = workerLogin.data.data.token;

  // TEST 3: Dynamic Catalog & Complaint Submission
  const catalogRes = await req('/catalog/catalog');
  assert.strictEqual(catalogRes.status, 200);
  assert.ok(catalogRes.data.data.brands.length >= 15, 'At least 15 AC brands seeded');
  const lgBrand = catalogRes.data.data.brands.find((b) => b.name === 'LG');
  const modelsRes = await req(`/catalog/${lgBrand._id}/models`);
  assert.ok(modelsRes.data.data.length >= 1);
  const lgModel = modelsRes.data.data[0];

  const fd = new FormData();
  fd.append('title', 'AC Not Cooling Effectively');
  fd.append('problemCategory', 'AC Not Cooling');
  fd.append('description', 'Indoor unit runs but warm air is blowing.');
  fd.append('acBrandId', lgBrand._id);
  fd.append('acBrandName', lgBrand.name);
  fd.append('acModelId', lgModel._id);
  fd.append('acModelName', lgModel.modelName);
  fd.append('acType', 'Split');
  fd.append('acCapacity', '1.5 Ton');
  fd.append('priority', 'High');
  fd.append('serviceAddress', '12, KK Nagar, Madurai');
  fd.append('preferredDate', new Date().toISOString().split('T')[0]);
  fd.append('preferredTime', '11:00');

  const cmpCreate = await req('/complaints', { method: 'POST', token: custToken, body: fd, isFormData: true });
  assert.strictEqual(cmpCreate.status, 201);
  const complaintObjectId = cmpCreate.data.data._id;

  // Verify complaint appears in Admin Dashboard
  const adminCmps = await req('/complaints/admin/all', { token: adminToken });
  assert.ok(adminCmps.data.data.some((c) => c._id === complaintObjectId));

  // Verify review CANNOT be submitted before completion
  const earlyReview = await req('/reviews', {
    method: 'POST',
    token: custToken,
    body: { complaintId: complaintObjectId, rating: 5, description: 'Too early!' }
  });
  assert.strictEqual(earlyReview.status, 400);
  console.log('PASS: TEST 3 - Dynamic AC Catalog, Complaint Submission & Pre-completion Review Block');

  // TEST 4: Worker Assignment
  const approveCmp = await req(`/complaints/${complaintObjectId}/decision`, {
    method: 'PATCH',
    token: adminToken,
    body: { action: 'approve', adminRemarks: 'Approved for dispatch' }
  });
  assert.strictEqual(approveCmp.status, 200);

  const assignCmp = await req(`/complaints/${complaintObjectId}/assign`, {
    method: 'PATCH',
    token: adminToken,
    body: { workerId }
  });
  assert.strictEqual(assignCmp.status, 200);
  assert.strictEqual(assignCmp.data.data.status, 'Assigned');

  const workerDash = await req('/worker/dashboard', { token: workerToken });
  assert.ok(workerDash.data.data.jobs.some((j) => j._id === complaintObjectId));
  console.log('PASS: TEST 4 - Admin Approval & Worker Assignment');

  // TEST 5: Service Completion by Worker
  for (const st of ['Worker Accepted', 'In Progress', 'Work Completed']) {
    const upd = await req(`/worker/jobs/${complaintObjectId}/status`, {
      method: 'PATCH',
      token: workerToken,
      body: { status: st, workNotes: `Step ${st}` }
    });
    assert.strictEqual(upd.status, 200);
    assert.strictEqual(upd.data.data.status, st);
  }
  console.log('PASS: TEST 5 - Worker Job Acceptance, Progress & Completion');

  // TEST 6: Worker Bill Generation, Admin Approval & Customer PDF Download
  const workerBillRes = await req('/bills', {
    method: 'POST',
    token: workerToken,
    body: {
      complaintId: complaintObjectId,
      items: [
        { description: 'Service Labour', category: 'Labour', quantity: 1, unitPrice: 600 },
        { description: 'R32 Gas Refill', category: 'Gas Refilling', quantity: 1, unitPrice: 1800 }
      ],
      gstPercent: 18,
      discount: 100
    }
  });
  assert.strictEqual(workerBillRes.status, 201);
  const billId = workerBillRes.data.data._id;
  assert.strictEqual(workerBillRes.data.data.approvalStatus, 'Pending');
  // Backend calculation: subtotal = 2400, gst = 432, discount = 100 => total = 2732
  assert.strictEqual(workerBillRes.data.data.totalAmount, 2732);

  // Customer cannot download unapproved bill PDF
  const unapprovedPdf = await req(`/bills/${billId}/pdf`, { token: custToken });
  assert.strictEqual(unapprovedPdf.status, 403);

  // Admin approves bill
  const approveBill = await req(`/bills/${billId}/approval`, {
    method: 'PATCH',
    token: adminToken,
    body: { action: 'approve' }
  });
  assert.strictEqual(approveBill.status, 200);

  // Customer can now download approved PDF
  const approvedPdf = await req(`/bills/${billId}/pdf`, { token: custToken });
  assert.strictEqual(approvedPdf.status, 200);
  assert.ok(approvedPdf.buffer.slice(0, 4).toString() === '%PDF', 'Valid PDF header expected');

  // Payment security: customer click records Pending, only Admin/Worker confirms Paid
  const payInit = await req('/bills/payments', {
    method: 'POST',
    token: custToken,
    body: { billId, method: 'UPI', transactionRef: 'UPI123456' }
  });
  assert.strictEqual(payInit.status, 201);
  assert.strictEqual(payInit.data.data.status, 'Pending');

  const payConfirm = await req(`/bills/payments/${payInit.data.data._id}/confirm`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Paid' }
  });
  assert.strictEqual(payConfirm.status, 200);
  assert.strictEqual(payConfirm.data.data.status, 'Paid');
  console.log('PASS: TEST 6 - Worker Billing, Backend Calculations, Admin Approval, PDF & Payment Verification');

  // TEST 7: Admin Independent Billing
  const fd2 = new FormData();
  fd2.append('title', 'PCB Check');
  fd2.append('problemCategory', 'General Maintenance');
  fd2.append('description', 'Routine PCB and coil cleaning');
  fd2.append('acBrandId', lgBrand._id);
  fd2.append('acBrandName', lgBrand.name);
  fd2.append('acType', 'Split');
  fd2.append('acCapacity', '1.5 Ton');
  fd2.append('priority', 'Low');
  fd2.append('serviceAddress', '12, KK Nagar, Madurai');
  fd2.append('preferredDate', new Date().toISOString().split('T')[0]);
  fd2.append('preferredTime', '14:00');
  const cmp2 = await req('/complaints', { method: 'POST', token: custToken, body: fd2, isFormData: true });
  const adminBillRes = await req('/bills', {
    method: 'POST',
    token: adminToken,
    body: {
      complaintId: cmp2.data.data._id,
      items: [{ description: 'Inspection', category: 'Labour', quantity: 1, unitPrice: 500 }],
      gstPercent: 18,
      discount: 0
    }
  });
  assert.strictEqual(adminBillRes.status, 201);
  assert.strictEqual(adminBillRes.data.data.approvalStatus, 'Approved');
  console.log('PASS: TEST 7 - Admin Independent Billing');

  // TEST 8: Customer Review After Completion & Single Review Enforcement
  const revRes = await req('/reviews', {
    method: 'POST',
    token: custToken,
    body: {
      complaintId: complaintObjectId,
      rating: 5,
      description: 'Excellent cooling restored quickly!'
    }
  });
  assert.strictEqual(revRes.status, 201);

  const dupRev = await req('/reviews', {
    method: 'POST',
    token: custToken,
    body: {
      complaintId: complaintObjectId,
      rating: 4,
      description: 'Duplicate review attempt'
    }
  });
  assert.strictEqual(dupRev.status, 409);

  const adminRevs = await req('/reviews', { token: adminToken });
  assert.ok(adminRevs.data.data.length >= 1);
  console.log('PASS: TEST 8 - Post-Completion Review & Duplicate Prevention');

  // TEST 9: Ownership Isolation & Data Persistence
  const otherAccess = await req(`/complaints/${complaintObjectId}`, { token: otherToken });
  assert.strictEqual(otherAccess.status, 403);

  const otherCustDash = await req('/customer/dashboard', { token: otherToken });
  assert.strictEqual(otherCustDash.data.data.stats.totalRequests, 0);

  const priyaDash = await req('/customer/dashboard', { token: custToken });
  assert.strictEqual(priyaDash.data.data.stats.totalRequests, 2);
  console.log('PASS: TEST 9 - Ownership Isolation & MongoDB Persistence');

  console.log('\nALL 9 END-TO-END WORKFLOW TESTS PASSED!');
};

runTests()
  .catch((err) => {
    console.error('E2E Test Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) server.close();
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });
