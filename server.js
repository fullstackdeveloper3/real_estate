const express = require('express');
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid'); // For generating unique IDs

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data', 'listings.json');

// --- Configuration ---
// Set EJS as templating engine
app.set('view engine', 'ejs');

// Serve static files (CSS, Images in public folder)
app.use(express.static('public'));

// Body Parsers for form data
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// --- Multer Config for Image Uploads ---
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: function(req, file, cb){
        // Save file with unique name + original extension
        cb(null, 'home-' + Date.now() + path.extname(file.originalname));
    }
});

// Accept only images, max 5MB
const upload = multer({
    storage: storage,
    limits: { fileSize: 5000000 },
    fileFilter: function(req, file, cb){
        checkFileType(file, cb);
    }
}).single('image'); // 'image' is the name field in the HTML form

function checkFileType(file, cb){
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if(mimetype && extname){
        return cb(null,true);
    } else {
        cb('Error: Images Only!');
    }
}

// --- Helper Functions for Data ---
const getListings = () => {
    try {
        const dataBuffer = fs.readFileSync(DATA_FILE);
        const dataJSON = dataBuffer.toString();
        return JSON.parse(dataJSON);
    } catch (e) {
        return [];
    }
};

const saveListing = (listing) => {
    const listings = getListings();
    listings.push(listing);
    fs.writeFileSync(DATA_FILE, JSON.stringify(listings, null, 2));
};

// existing helper functions...

const getListingById = (id) => {
    const listings = getListings();
    // Use JavaScript's .find() method to locate the array item with the matching ID
    return listings.find(listing => listing.id === id);
};

// --- Routes ---

// 1. Home Page Route (The design from the image)
app.get('/', (req, res) => {
    res.render('index', { title: 'Home' });
});

// 2. View Listings Route
app.get('/listings', (req, res) => {
    const listings = getListings();
    res.render('listings', {
        title: 'View Properties',
        listings: listings
    });
});
// 2. View Listings Route (Existing)
app.get('/listings', (req, res) => {
    const listings = getListings();
    res.render('listings', {
        title: 'View Properties',
        listings: listings
    });
});

// --- NEW ROUTE HERE ---

// 2b. View Single Listing Detail Route (The ":" indicates a dynamic parameter)
app.get('/listings/:id', (req, res) => {
    // Get the ID from the URL URL parameters
    const listingId = req.params.id;
    
    // Find the specific listing
    const matchedListing = getListingById(listingId);

    // Check if listing exists
    if (matchedListing) {
        res.render('detail', {
            title: matchedListing.title, // Set page title to property title
            listing: matchedListing // Pass the single listing object to the view
        });
    } else {
        // If ID not found, show an error or redirect. For now, simple error message.
        res.status(404).send('Property not found. It may have been removed.');
    }
});

// 3. Add Listing Page Route (Existing...)

// 3. Add Listing Page Route (The Form)
app.get('/add', (req, res) => {
    res.render('add-listing', { title: 'Add Property' });
});

// 4. Handle Form Submission (POST)
app.post('/add', (req, res) => {
    upload(req, res, (err) => {
        if(err){
            res.render('add-listing', { msg: err, title: 'Add Property' });
        } else {
            if(req.file == undefined){
                 res.render('add-listing', { msg: 'Error: No File Selected!', title: 'Add Property' });
            } else {
                // Create new listing object
                const newListing = {
                    id: uuidv4(),
                    title: req.body.title,
                    // Add this new line:
                    listingType: req.body.listingType, 
                    price: req.body.price,
                    description: req.body.description,
                    email: req.body.email,
                    phone: req.body.phone,
                    image: `/uploads/${req.file.filename}`
                };

                saveListing(newListing);
                res.redirect('/listings');
            }
        }
    });
});


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});