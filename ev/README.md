# ⚡ EV Charging Station Booking System

A full-stack web application for booking EV charging stations online with modern UI, complete functionality, payment processing, and admin panel.

---

## 📋 Project Overview

### 🎯 Features Implemented

#### **User Features**
- ✅ User Registration & Sign Up
- ✅ User Login & Logout with password encryption
- ✅ User Profile Management
- ✅ Browse Charging Stations
- ✅ Search Stations by City, Pincode, Charging Type, Price
- ✅ Real-time Slot Availability Check
- ✅ Complete Booking System
- ✅ Multiple Payment Methods (Card, UPI, Wallet, Net Banking)
- ✅ Payment Processing (Simulated)
- ✅ View Booking History
- ✅ Cancel Bookings with Refunds
- ✅ QR Code Generation for Bookings
- ✅ Responsive Mobile Design
- ✅ Dark Mode UI (EV-themed)

#### **Admin Features**
- ✅ Admin Dashboard with Statistics
- ✅ Add New Charging Stations
- ✅ Add / Edit charging stations (pricing, ports, active status)
- ✅ Manage charging slots (block dates for maintenance/holidays)
- ✅ View All Bookings
- ✅ Track Total Revenue
- ✅ Manage booking status & payment status
- ✅ Manage users (activate/disable, admin roles)
- ✅ Generate reports (summary + bookings CSV export)
- ✅ Support ticket management

#### **Technical Features**
- ✅ Google Maps API Integration (Ready)
- ✅ QR Code Generation for Confirmations
- ✅ Secure Password Hashing
- ✅ SQLite Database
- ✅ RESTful API Backend
- ✅ Session Management
- ✅ Form Validation
- ✅ Error Handling

---

## 📁 Project Structure

```
ev-charging-system/
├── app.py                          # Main Flask application
├── requirements.txt                # Python dependencies
├── ev_charging.db                  # SQLite Database (auto-created)
├── templates/
│   ├── index-full.html            # Home page with hero section
│   ├── login-full.html            # User login page
│   ├── register-full.html         # User registration page
│   ├── stations-full.html         # Browse charging stations
│   ├── search-full.html           # Advanced search page
│   ├── booking-full.html          # Booking form
│   ├── payment-full.html          # Payment processing
│   ├── bookings-full.html         # User's booking history
│   └── admin-full.html            # Admin control panel
└── README.md                       # This file
```

---

## 🛠️ Technology Stack

### **Frontend**
- HTML5
- CSS3 (Modern, Responsive)
- JavaScript (Vanilla, No frameworks)
- Font Awesome Icons
- Responsive Design (Mobile, Tablet, Desktop)

### **Backend**
- Python 3.8+
- Flask 2.3.0
- Flask-CORS 4.0.0

### **Database**
- SQLite3 (File-based, no server needed)

### **Additional Libraries**
- Werkzeug (Password hashing)
- qrcode (QR code generation)
- Pillow (optional; enables PNG QR codes)

---

## 📊 Database Schema

### **Users Table**
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_admin BOOLEAN DEFAULT 0
);
```

### **Charging Stations Table**
```sql
CREATE TABLE charging_stations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    pincode TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    total_ports INTEGER DEFAULT 4,
    charging_types TEXT,
    price_per_hour REAL NOT NULL,
    image_url TEXT,
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### **Bookings Table**
```sql
CREATE TABLE bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL,
    station_id INTEGER NOT NULL,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    duration INTEGER NOT NULL,
    total_price REAL NOT NULL,
    status TEXT DEFAULT 'confirmed',
    payment_status TEXT DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(station_id) REFERENCES charging_stations(id)
);
```

### **Payments Table**
```sql
CREATE TABLE payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_id TEXT UNIQUE NOT NULL,
    booking_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    payment_method TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    transaction_id TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(booking_id) REFERENCES bookings(id)
);
```

---

## 🚀 Setup & Installation

### **Step 1: Install Python (if not already installed)**
- Download from: https://www.python.org/downloads/
- Make sure to check "Add Python to PATH" during installation

### **Step 2: Clone or Download the Project**
```bash
# Navigate to project directory
cd C:\ev
```

### **Step 3: Create Virtual Environment (Optional but Recommended)**
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### **Step 4: Install Dependencies**
```bash
pip install -r requirements.txt
```

### **Step 5: Run the Application**
```bash
python app.py
```

The application will start at: **http://localhost:5000**

---

## 📱 How to Use

### **For Regular Users:**

   - View featured stations
   - Learn about the service
   - Access navigation menu

   - Create account with name, email, phone, password
   - Password encrypted using Werkzeug

   - Enter email and password
   - Session is maintained

   - View all charging stations
   - Filter by city or pincode
   - See prices and charging types

   - Search by city
   - Filter by price range
   - Filter by charging type

   - Select booking date and time
   - Choose duration
   - See price breakdown
   - Select payment method

   - Choose payment method:
     - 💳 Credit Card
     - 📱 UPI
     - 👛 Digital Wallet
     - 🏦 Net Banking
   - Complete payment (simulated)

   - See all your bookings
   - Filter by status
   - View booking details
   - Download QR code
   - Cancel bookings

### **For Admin Users:**

   - Must have `is_admin = 1` in database

2. **Dashboard Tab**
   - View total revenue
   - See total bookings
   - Check user count
   - Monitor active stations

3. **Manage Stations Tab**
   - Add new charging stations
   - Set location (latitude/longitude)
   - Configure ports and charging types
   - Set pricing

4. **View Bookings Tab**
   - See all bookings from all users
   - Check payment status
   - Monitor booking timeline

---

## 🔌 API Endpoints

### **Authentication**
```
POST   /api/register              - User registration
POST   /api/login                 - User login
POST   /api/logout                - User logout
GET    /api/user/profile          - Get user profile
```

### **Charging Stations**
```
GET    /api/stations              - Get all stations (with filters)
GET    /api/stations/<id>         - Get specific station
GET    /api/stations/<id>/availability - Check slot availability
```

### **Bookings**
```
POST   /api/bookings              - Create new booking
GET    /api/bookings              - Get user's bookings
POST   /api/bookings/<id>/cancel  - Cancel booking
```

### **Payments**
```
POST   /api/payments/process      - Process payment
```

### **Admin**
```
GET    /api/admin/dashboard       - Get dashboard statistics
POST   /api/admin/stations        - Add new station
GET    /api/admin/bookings        - Get all bookings
```

### **QR Code**
```
GET    /api/qr/<booking_id>       - Generate QR code for booking
```

---

## 🔒 Security Features

✅ **Password Encryption**
- Werkzeug generate_password_hash

✅ **Session Management**
- Flask sessions for user authentication

✅ **SQL Injection Protection**
- Parameterized queries

✅ **CORS Enabled**
- Flask-CORS for cross-origin requests

✅ **Input Validation**
- Form validation on frontend and backend

---

## 📊 Sample Data

The application comes with pre-loaded sample data:

| Station | City | Charging Type | Price |
|---------|------|---------------|-------|
| Fast Charge Hub | Mumbai | DC Fast (0-80% in 30min) | ₹50/hr |
| Green Energy Point | Delhi | Standard (0-100% in 2hrs) | ₹30/hr |
| Ultra Charge Station | Bangalore | Ultra Fast (0-90% in 20min) | ₹75/hr |
| EV Power Hub | Hyderabad | Premium (0-100% in 1.5hrs) | ₹40/hr |
| Swift Charge | Pune | Fast (0-85% in 45min) | ₹45/hr |
| Smart Charge | Kolkata | Smart (0-100% in 2.5hrs) | ₹25/hr |

---

## 🎨 UI/UX Features

- **Modern Dark Theme**: EV-focused color scheme (cyan/teal)
- **Responsive Design**: Works on mobile, tablet, desktop
- **Smooth Animations**: Fade-ins, scale effects, transitions
- **Glassmorphism**: Modern glass effect on cards
- **Icon Integration**: Font Awesome icons throughout
- **Gradient Backgrounds**: Visual appeal
- **Hover Effects**: Interactive feedback
- **Form Validation**: Real-time error messages

---

## 🗺️ Google Maps Integration

To enable Google Maps functionality:

1. Get API Key: https://console.cloud.google.com/
2. Add to `booking.html` (line 72):
   ```html
   <script src="https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY_HERE"></script>
   ```

Without API key, the map shows a fallback UI.

---

## 🔧 Configuration

### **Change Port**
Edit `app.py` line 435:
```python
app.run(debug=True, port=8000)  # Change 5000 to desired port
```

### **Database Location**
Edit `app.py` line 14:
```python
DATABASE = 'path/to/ev_charging.db'
```

### **Secret Key**
Edit `app.py` line 17:
```python
app.secret_key = 'your-secret-key-here'
```

---

## 📝 Test Accounts

### **Regular User**
```
Email: user@test.com
Password: password123
```

### **Admin User**
(Need to create and set `is_admin = 1` in database)

---

## 🐛 Troubleshooting

### **Port Already in Use**
```bash
# Change port in app.py or kill process
# Windows: netstat -ano | findstr :5000
# Linux: lsof -i :5000
```

### **Module Not Found**
```bash
pip install -r requirements.txt
```

### **Database Locked**
```bash
# Delete ev_charging.db and restart app
```

### **Google Maps Not Showing**
- Add valid API key in booking.html
- Check browser console for errors

---

## 📈 Future Enhancements

- [ ] Email notifications on booking confirmation
- [ ] SMS alerts for charging status
- [ ] Real-time slot availability updates (WebSockets)
- [ ] Mobile app (React Native/Flutter)
- [ ] Payment gateway integration (Razorpay, PayPal)
- [ ] User reviews and ratings
- [ ] Loyalty points system
- [ ] Multiple language support
- [ ] Advanced analytics dashboard
- [ ] Vehicle registration feature
- [ ] Monthly subscription plans
- [ ] Corporate account management

---

## 📞 Support & Contact

For issues or questions:
- Check the README
- Review the code comments
- Check browser console (F12) for errors
- Verify database integrity

---

## 📄 License

This project is created for educational purposes. Free to use and modify.

---

## 👥 Credits

**Created for:** EV Charging Station Booking System
**Version:** 1.0
**Last Updated:** February 2026

---

## 🚀 Quick Start Commands

```bash
# 1. Navigate to project
cd C:\ev

# 2. Create virtual environment
python -m venv venv

# 3. Activate virtual environment
venv\Scripts\activate          # Windows
source venv/bin/activate       # macOS/Linux

# 4. Install dependencies
pip install -r requirements.txt

# 5. Run application
python app.py

# 6. Open in browser
```

---

## 📚 Documentation Files

- `README.md` - This file
- `app.py` - Backend source code
- `requirements.txt` - Python dependencies
- `templates/` - Frontend HTML files

---

**Happy Charging! ⚡🚗**
