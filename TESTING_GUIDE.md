# 🧪 Testing Guide - Invoice Download Feature

## 🌐 Testing Web Application (Next.js)

### Prerequisites
1. Make sure your dev server is running:
   ```bash
   npm run dev
   ```
2. Open your browser and go to: `http://localhost:3000`
3. Make sure you're logged in

### Test 1: Download Invoice from List Page

**Steps:**
1. Navigate to `/invoices` page
2. You should see a list of invoices (or create one first)
3. Each invoice card should have two buttons:
   - "Download PDF" button
   - "Download HTML" button
4. Click "Download PDF":
   - Should open browser print dialog
   - Choose "Save as PDF" as destination
   - Save the file
   - Verify the PDF looks correct
5. Click "Download HTML":
   - Should automatically download an HTML file
   - Open the HTML file in a browser
   - Verify it displays correctly

**Expected Result:**
- ✅ Buttons are visible on each invoice
- ✅ PDF opens print dialog
- ✅ HTML file downloads automatically
- ✅ Invoice content is correct

### Test 2: Preview Invoice Before Saving

**Steps:**
1. Navigate to `/invoices/new` page
2. Fill in the form:
   - Select a client (or create new one)
   - Enter invoice number (e.g., "INV-001")
   - Fill in line items
3. Click "Preview PDF" button
4. Browser print dialog should open
5. Verify the preview shows all invoice details correctly

**Expected Result:**
- ✅ "Preview PDF" button is visible
- ✅ Button is enabled after filling client and invoice number
- ✅ Preview shows correct invoice data
- ✅ All line items are displayed

### Test 3: Create and Download New Invoice

**Steps:**
1. Go to `/invoices/new`
2. Create a complete invoice:
   - Select client
   - Enter invoice number
   - Add multiple line items
   - Verify totals are calculated correctly
3. Click "Save Invoice"
4. After saving, you'll be redirected to `/invoices`
5. Find your new invoice in the list
6. Click "Download PDF" on the new invoice
7. Verify the downloaded invoice matches what you created

**Expected Result:**
- ✅ Invoice saves successfully
- ✅ Invoice appears in list
- ✅ Download works correctly
- ✅ All data matches what was entered

## 🐍 Testing Python Desktop Application

### Prerequisites
1. Install dependencies:
   ```bash
   cd python-desktop-app
   pip install -r requirements.txt
   ```
2. Make sure you have at least one invoice in the database

### Test 1: Download Invoice from List

**Steps:**
1. Run the Python app:
   ```bash
   python main.py
   ```
2. Click "Invoices" in the sidebar
3. You should see a list of invoices
4. Click on an invoice in the list to select it
5. Click "📥 Download Selected Invoice" button
6. A file dialog should open
7. Choose a location to save the PDF
8. Click "Save"
9. Open the saved PDF file
10. Verify it contains all invoice information

**Expected Result:**
- ✅ Invoice list displays correctly
- ✅ Download button is visible
- ✅ File dialog opens
- ✅ PDF is generated and saved
- ✅ PDF content is correct

### Test 2: Create and Download New Invoice

**Steps:**
1. In the Python app, go to "Invoices"
2. Click "+ Add Invoice"
3. Fill in the form:
   - Invoice Number: "INV-001"
   - Select a client
   - Enter issue date and due date
   - Enter subtotal and tax
4. Click "Save"
5. The invoice should appear in the list
6. Select the new invoice
7. Click "Download Selected Invoice"
8. Save the PDF
9. Verify the PDF matches the invoice data

**Expected Result:**
- ✅ Invoice saves successfully
- ✅ Invoice appears in list
- ✅ Download works
- ✅ PDF matches invoice data

## 🔍 What to Check in Downloaded Files

### PDF/HTML Should Include:
- ✅ Company name/logo (if uploaded)
- ✅ Invoice number
- ✅ Client name and email
- ✅ Issue date and due date
- ✅ All line items (description, quantity, price, total)
- ✅ Subtotal, tax, and total amounts
- ✅ Invoice status
- ✅ Professional formatting
- ✅ Footer with "Thank you" message

### Common Issues to Check:
- ❌ Missing data
- ❌ Incorrect calculations
- ❌ Formatting issues
- ❌ Missing line items
- ❌ Wrong dates
- ❌ Incorrect totals

## 🐛 Troubleshooting

### Web App Issues:

**Problem: Print dialog doesn't open**
- Solution: Check browser popup blocker settings
- Allow popups for localhost

**Problem: HTML doesn't download**
- Solution: Check browser download settings
- Verify file permissions

**Problem: Invoice data is missing**
- Solution: Check browser console for errors
- Verify invoice data structure

### Python App Issues:

**Problem: "reportlab not found"**
- Solution: Run `pip install reportlab`

**Problem: "Permission denied" when saving**
- Solution: Choose a different save location
- Check folder permissions

**Problem: PDF is empty or corrupted**
- Solution: Check invoice data in database
- Verify line items are in correct format

## ✅ Test Checklist

### Web Application:
- [ ] Invoice list page loads
- [ ] Download PDF button works
- [ ] Download HTML button works
- [ ] Preview PDF works on create page
- [ ] Downloaded files open correctly
- [ ] All invoice data is present
- [ ] Formatting looks professional

### Python Application:
- [ ] App starts without errors
- [ ] Invoices list displays
- [ ] Download button is visible
- [ ] File dialog opens
- [ ] PDF saves successfully
- [ ] PDF opens correctly
- [ ] All data is correct

## 🎯 Quick Test Commands

### Web App:
```bash
# Start dev server
npm run dev

# Open browser
# Go to: http://localhost:3000/invoices
# Click "Download PDF" on any invoice
```

### Python App:
```bash
# Install dependencies
cd python-desktop-app
pip install reportlab

# Run app
python main.py

# In app: Go to Invoices → Select invoice → Click Download
```

## 📊 Test Data

If you don't have invoices yet, create test data:

### Web App:
1. Go to `/invoices/new`
2. Create invoice with:
   - Invoice #: TEST-001
   - Client: Test Client
   - Line items: Add 2-3 items
   - Save and download

### Python App:
1. Click "+ Add Invoice"
2. Fill in test data
3. Save
4. Download

---

**Follow these steps to test the invoice download feature!** 🧪✨

