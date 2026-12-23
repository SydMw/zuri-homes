// ------------------------------------------------------------
// Everything a business owner needs to change lives in this file.
// Prices are in Kenya shillings (KES) per night.
// "booked" holds nights that are already taken (YYYY-MM-DD).
// List each night the guest sleeps there, not the checkout day.
// ------------------------------------------------------------

const SITE = {
  name: "Zuri Homes",
  tagline: "Home of comfort and peace",
  whatsapp: "254142077333", // 0142 077 333 in international form, no + or spaces
  phoneDisplay: "0142 077 333",
  // second number: calls and WhatsApp. Booking requests still go to the number above.
  phone2: "254701787024",
  phone2Display: "0701 787 024",
  phone2WhatsApp: true, // 0701 787 024 is also on WhatsApp
  email: "zurihomesbnb@gmail.com",
  tiktok: "https://www.tiktok.com/@zurihomes.airbnb",
  tiktokHandle: "zurihomes.airbnb",
  facebook: "https://www.facebook.com/profile.php?id=61597593854044",
  facebookName: "Zuri Homes", // the page has no @username, so the site shows this name
  location: "Voi, along the Nairobi to Mombasa highway",
  // map pin: 3°23'56.0"S 38°32'55.8"E
  mapLat: -3.398889,
  mapLng: 38.548833,
  // Google Business Profile. The map, directions and review button use these.
  googlePlaceId: "ChIJt50qrMQpORgR--ks06TvmtQ",
  googleCid: "15319820573650774523",
  // Google Maps browser key that shows the profile's reviews on this site. Empty = off.
  // Anyone can see it, so in Google Cloud it must be limited to zurihomes.co.ke
  // and to a small number of requests a day.
  googleReviewsKey: "",
  // Apartment photos that fade and slowly zoom behind the heading at the top of the page.
  // Keep nearby places (SGR, Tsavo, Java) out of this list.
  heroImages: [
    "photos/2br-bedroom-main.jpg",
    "photos/studio-bed.jpg",
    "photos/2br-sitting-room.jpg",
    "photos/studio-tv-window.jpg",
    "photos/2br-bedroom-second.jpg",
  ],
  heroSeconds: 6, // how long each photo shows
  // false: hide every price and ask guests to get a quote on WhatsApp.
  // Set to true once the real prices below are confirmed.
  showPrices: false,
  usdRate: 129, // 1 USD in KES, used by the currency switch
  depositPercent: 50, // PLACEHOLDER: confirm with the owner
  // Hidden while empty. Once the owner confirms, fill in both, for example "2:00 pm" and "10:30 am".
  checkInTime: "",
  checkOutTime: "",
};

// PLACEHOLDER: prices and guest numbers are guesses until the owner confirms them.
// Studio and two bedroom photos are the owner's own; one bedroom photos were
// cut from the flyer and matched to the unit by guess.
const LISTINGS = [
  {
    id: "studio",
    name: "Studio Apartment",
    type: "Studio",
    guests: 2, bedrooms: 0, beds: 1, baths: 1,
    price: 3500, cleaningFee: 0, minNights: 1,
    amenities: ["Wi-Fi", "Security", "Parking", "TV", "Work desk", "Sofa", "Water dispenser"],
    description: "A bright, cozy studio with a double bed, a work desk and a TV corner with a sofa. Big windows let in plenty of light. A good fit for one or two people passing through Voi or staying a few days for work.",
    photos: ["photos/studio-bed.jpg", "photos/studio-tv-window.jpg", "photos/studio-desk.jpg", "photos/studio-sitting.jpg"],
    booked: [],
  },
  {
    id: "one-bedroom",
    name: "One Bedroom Apartment",
    type: "One bedroom",
    guests: 2, bedrooms: 1, beds: 1, baths: 1,
    price: 5000, cleaningFee: 0, minNights: 1,
    amenities: ["Wi-Fi", "Security", "Parking", "Kitchen", "TV", "Sitting room"],
    description: "A one-bedroom apartment with a comfortable sitting room and a separate bedroom. Soft beds, warm lights and comfy spots to sit back and unwind.",
    photos: ["photos/living-green.jpg", "photos/kitchen.jpg"],
    booked: [],
  },
  {
    id: "two-bedroom",
    name: "Two Bedroom Apartment",
    type: "Two bedroom",
    guests: 4, bedrooms: 2, beds: 2, baths: null,
    price: 8000, cleaningFee: 0, minNights: 1,
    amenities: ["Wi-Fi", "Security", "Parking", "Kitchen", "Toaster and kettle", "TV", "Sitting room", "Ceiling fans"],
    description: "Two bedrooms with soft beds, ceiling fans and big windows looking out to the hills, plus a sitting room and a kitchen with the basics ready for you. Room for a family or a small group.",
    photos: ["photos/2br-bedroom-main.jpg", "photos/2br-bedroom-second.jpg", "photos/living-grey.jpg", "photos/2br-sitting-room.jpg", "photos/2br-kitchen.jpg", "photos/2br-wall-art.jpg"],
    booked: [],
  },
];

// Paid add-ons shown on the booking form. Leave empty to hide that part.
// Example: { id: "sgr", name: "Pickup from Voi SGR station", price: 800, unit: "trip", per: "trip" }
const EXTRAS = [];

// "Facilities and service" grid. icon: pin, car, wifi, shield, sofa, chat
const FEATURES = [
  { title: "Prime location", text: "On the Nairobi to Mombasa highway, a short trip from the Voi SGR station and Tsavo National Park.", icon: "pin" },
  { title: "Parking", text: "Parking is available, so you can arrive by car without worrying where to leave it.", icon: "car" },
  { title: "Free Wi-Fi", text: "Stay connected for work, video calls and streaming in every apartment.", icon: "wifi" },
  { title: "Security", text: "The apartments have security, so you can rest easy during your stay.", icon: "shield" },
  { title: "Fully furnished", text: "Soft beds, a comfortable sitting area and a TV, ready for you when you arrive.", icon: "sofa" },
  { title: "Easy booking", text: "Pick your dates on this site and confirm with us on WhatsApp in a few minutes.", icon: "chat" },
];

// Items with a photo get a large photo panel; the rest show as icon cards.
const NEARBY = [
  { title: "Voi SGR station", label: "Getting here", text: "The Madaraka Express stops at Voi on its way between Nairobi and Mombasa, and the station is a short ride from our apartments. Send us your train time on WhatsApp and we will help you plan your arrival.", icon: "train", photo: "photos/sgr-train.jpg" },
  { title: "Tsavo National Park", label: "Safari", text: "Home of Kenya's famous red elephants. The park gate at Voi is close by, so you can head out early for a game drive and be back in time for dinner.", icon: "elephant", photo: "photos/tsavo-elephant.jpg" },
  { title: "Java House and ArtCaffe", label: "Eat and drink", text: "Breakfast, coffee and full meals at Java House and ArtCaffe, a short walk or drive from our apartments along the highway. Handy for a morning coffee before you set off.", icon: "coffee", photo: "photos/java-house.jpg" },
];

// Real guest reviews only. The reviews section stays hidden while this is empty.
// Example: { name: "Wanjiru K.", from: "Nairobi", stay: "One Bedroom Apartment", rating: 5, text: "..." }
const REVIEWS = [];

const FAQS = [
  { q: "Is Zuri Homes an Airbnb in Voi?", a: "We offer the kind of stay people mean by an Airbnb: a furnished apartment of your own for a short stay. We are an independent business, so you book directly with us on WhatsApp." },
  { q: "How do I book?", a: "Pick your apartment and dates on this site and send the request. It opens WhatsApp with your details filled in. We confirm the dates and send you the M-Pesa payment details." },
  { q: "Where are you?", a: "In Voi, along the Nairobi to Mombasa highway, near Java House and ArtCaffe." },
  { q: "Is there parking and security?", a: "Yes. All our apartments have parking and security." },
  { q: "Is there Wi-Fi?", a: "Yes, every apartment has Wi-Fi." },
  { q: "How far is the SGR station and Tsavo?", a: "The Voi SGR station and Tsavo National Park are both nearby. Ask us on WhatsApp and we can help you plan your trip." },
];
