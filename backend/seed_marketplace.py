"""
=======================================================================
  AI Shopieee — Full Marketplace Seed Script
  Creates 15 sellers × 100 products + 30 customers × purchases
  Run: python seed_marketplace.py
=======================================================================
"""
import os, sys, random, uuid
from datetime import datetime, timedelta
from pathlib import Path

# ── make sure backend is importable ───────────────────────────────────
sys.path.insert(0, str(Path(__file__).parent))
os.chdir(Path(__file__).parent)

from core.database import SessionLocal, engine, Base
from core.security import hash_password
from models.user import User
from models.product import Product
from models.order import Order, OrderItem, CartItem
from models.analytics import UserBehavior

Base.metadata.create_all(bind=engine)

def p(msg, color=""):
    codes = {"g": "\033[92m", "y": "\033[93m", "r": "\033[91m",
             "b": "\033[94m", "c": "\033[96m", "w": "\033[1m", "": ""}
    print(f"{codes.get(color,'')}{msg}\033[0m")

# ═══════════════════════════════════════════════════════════
#  SELLER DEFINITIONS  (15 sellers)
# ═══════════════════════════════════════════════════════════
SELLERS = [
    {"username":"techvista_elec","email":"techvista@shopieee.com","full_name":"Rohan Mehta",
     "business_name":"TechVista Electronics","business_description":"Premium laptops, monitors, and PC accessories",
     "categories":["Electronics","Laptops","Monitors"]},
    {"username":"phonemart_india","email":"phonemart@shopieee.com","full_name":"Sneha Gupta",
     "business_name":"PhoneMart India","business_description":"Best smartphones and tablets at unbeatable prices",
     "categories":["Mobiles","Tablets","Electronics"]},
    {"username":"gamezone_pro","email":"gamezone@shopieee.com","full_name":"Karan Rao",
     "business_name":"GameZone Pro","business_description":"Gaming gear — consoles, headsets, and accessories",
     "categories":["Gaming","Electronics","Accessories"]},
    {"username":"smarthome_hub","email":"smarthome@shopieee.com","full_name":"Priya Nair",
     "business_name":"SmartHome Solutions","business_description":"Smart devices, IoT gadgets and home automation",
     "categories":["Smart Devices","Home Appliances","Electronics"]},
    {"username":"trendy_wear","email":"trendywear@shopieee.com","full_name":"Aarti Singh",
     "business_name":"TrendyWear Fashion","business_description":"Latest fashion — clothing, accessories and footwear",
     "categories":["Fashion","Clothing","Accessories"]},
    {"username":"booknest_india","email":"booknest@shopieee.com","full_name":"Vikram Sharma",
     "business_name":"BookNest India","business_description":"Books across all genres — fiction, tech, self-help",
     "categories":["Books","Education","Stationery"]},
    {"username":"fitpeak_sports","email":"fitpeak@shopieee.com","full_name":"Arjun Patel",
     "business_name":"FitPeak Sports","business_description":"Sports equipment, gym gear and outdoor adventure",
     "categories":["Sports","Fitness","Outdoor"]},
    {"username":"glowup_beauty","email":"glowup@shopieee.com","full_name":"Divya Reddy",
     "business_name":"GlowUp Beauty Store","business_description":"Premium skincare, makeup and wellness products",
     "categories":["Beauty Products","Skincare","Wellness"]},
    {"username":"homenest_furn","email":"homenest@shopieee.com","full_name":"Suresh Kumar",
     "business_name":"HomeNest Furniture","business_description":"Modern furniture and home decor for every budget",
     "categories":["Furniture","Home Decor","Bedroom"]},
    {"username":"culinary_pro","email":"culinary@shopieee.com","full_name":"Meena Pillai",
     "business_name":"CulinaryPro Kitchen","business_description":"Kitchen appliances, cookware and culinary essentials",
     "categories":["Home Appliances","Kitchen","Cookware"]},
    {"username":"soundwave_audio","email":"soundwave@shopieee.com","full_name":"Rahul Verma",
     "business_name":"SoundWave Audio","business_description":"Premium headphones, speakers and audio equipment",
     "categories":["Electronics","Audio","Headphones"]},
    {"username":"officedesk_pro","email":"officedesk@shopieee.com","full_name":"Anil Joshi",
     "business_name":"OfficeDesk Pro","business_description":"Office equipment — monitors, printers and stationery",
     "categories":["Electronics","Office","Stationery"]},
    {"username":"kidsplay_world","email":"kidsplay@shopieee.com","full_name":"Kavita Menon",
     "business_name":"KidsPlay World","business_description":"Educational toys, games and children's products",
     "categories":["Toys","Kids","Education"]},
    {"username":"wellness_first","email":"wellness@shopieee.com","full_name":"Dr. Ananya Roy",
     "business_name":"WellnessFirst Health","business_description":"Health supplements, fitness and wellness products",
     "categories":["Health","Fitness","Wellness"]},
    {"username":"lenscapture_photo","email":"lenscapture@shopieee.com","full_name":"Deepak Iyer",
     "business_name":"LensCapture Photography","business_description":"Cameras, lenses and photography accessories",
     "categories":["Electronics","Cameras","Photography"]},
]

# ═══════════════════════════════════════════════════════════
#  PRODUCT TEMPLATES  (per category)
# ═══════════════════════════════════════════════════════════
PRODUCT_TEMPLATES = {
    "Electronics": [
        ("Sony Bravia {size}\" 4K UHD Smart TV","Sony",22000,180000,"4K UHD display, Android TV, Dolby Atmos, Built-in Alexa"),
        ("LG OLED {size}\" Smart TV","LG",35000,220000,"OLED self-lit pixels, 120Hz refresh rate, WebOS"),
        ("Samsung Galaxy Tab S{ver}","Samsung",18000,90000,"AMOLED display, {ram}GB RAM, S-Pen support"),
        ("Dell {model} 24\" Monitor","Dell",8500,45000,"IPS panel, 144Hz, 1ms response, USB-C"),
        ("HP 27\" 4K Display Monitor","HP",12000,55000,"4K IPS, 60Hz, HDR400, USB hub"),
        ("Logitech MX Keys Advanced Keyboard","Logitech",5500,12000,"Wireless, backlit, multi-device, USB-C charging"),
        ("Razer DeathAdder V{ver} Gaming Mouse","Razer",2800,8500,"20000 DPI, 6 buttons, RGB, drag-free cable"),
        ("Anker PowerCore {cap}mAh Power Bank","Anker",1200,6000,"Fast charge, dual output, LED indicator"),
        ("TP-Link Archer {model} WiFi Router","TP-Link",1800,9000,"Dual band, {speed}Mbps, 4 antennas"),
        ("Belkin {watt}W USB-C Fast Charger","Belkin",1500,4500,"GaN technology, compact, universal compatibility"),
    ],
    "Laptops": [
        ("Dell XPS {size} Core i{gen} Laptop","Dell",65000,185000,"FHD OLED display, {ram}GB RAM, {ssd}GB SSD"),
        ("HP Spectre x360 {size}\" 2-in-1","HP",75000,160000,"Touch display, i7, 16GB RAM, Intel Iris Xe"),
        ("Lenovo ThinkPad X{ver}","Lenovo",55000,140000,"Military-grade durability, i{gen}, 16GB, Fingerprint"),
        ("ASUS ROG Strix G{ver} Gaming","ASUS",70000,200000,"144Hz, RTX 4060, i9, 32GB RAM, mechanical keys"),
        ("MSI Katana GF{ver} Gaming","MSI",55000,130000,"144Hz IPS, RTX 3050, i7 12th Gen, 16GB RAM"),
        ("Acer Aspire {ver} Laptop","Acer",35000,75000,"FHD, Ryzen 5, 8GB RAM, 512GB SSD, WiFi 6"),
        ("MacBook Air M{ver} 13\"","Apple",90000,145000,"M{ver} chip, 8GB unified memory, 256GB SSD"),
        ("MacBook Pro M{ver} 14\"","Apple",170000,280000,"M{ver} Pro chip, Liquid Retina XDR, 18GB RAM"),
        ("Microsoft Surface Laptop {ver}","Microsoft",75000,140000,"PixelSense touchscreen, i5/i7, 16GB, Alcantara"),
        ("Huawei MateBook X Pro {yr}","Huawei",65000,120000,"3K OLED, Core i7, 16GB, 1TB, Slim design"),
    ],
    "Mobiles": [
        ("Samsung Galaxy S{ver} 5G","Samsung",45000,140000,"{ram}GB RAM, 200MP camera, Snapdragon 8 Gen 2"),
        ("iPhone {ver} Pro Max","Apple",100000,185000,"A17 Pro chip, 48MP ProRAW, Dynamic Island"),
        ("OnePlus {ver} Pro 5G","OnePlus",55000,95000,"Fluid AMOLED, Hasselblad camera, 100W charging"),
        ("Xiaomi {model} Ultra","Xiaomi",35000,75000,"Leica optics, MIUI 14, 6.73\" AMOLED, 120W"),
        ("Realme GT {ver} Pro","Realme",28000,55000,"Snapdragon 8 Gen 2, 150W turbo charge, 6.74\""),
        ("Oppo Find X{ver} Pro","Oppo",65000,115000,"Hasselblad co-engineered, 100W wireless charge"),
        ("Vivo X{ver} Pro","Vivo",45000,85000,"ZEISS optics, 80W flash charge, 6.78\" curved"),
        ("Google Pixel {ver} Pro","Google",75000,130000,"Google AI camera, 7 years updates, Tensor G{ver}"),
        ("Nothing Phone ({ver})","Nothing",25000,55000,"Glyph interface, Snapdragon 8+ Gen 1, 50MP"),
        ("iQOO {ver} Legend","iQOO",35000,80000,"Dimensity 9300, 144Hz AMOLED, 120W charging"),
    ],
    "Gaming": [
        ("PlayStation 5 Disc Edition","Sony",54000,60000,"4K gaming, 120fps, SSD, DualSense haptic controller"),
        ("Xbox Series X Console","Microsoft",52000,58000,"4K 120fps, Quick Resume, 1TB SSD, Game Pass ready"),
        ("Nintendo Switch OLED Model","Nintendo",35000,42000,"7\" OLED screen, 64GB storage, enhanced audio"),
        ("Razer Huntsman Elite Keyboard","Razer",12000,18000,"Optical switches, RGB, wrist rest, USB pass-through"),
        ("SteelSeries Arctis Nova Pro Headset","SteelSeries",15000,25000,"High-fidelity audio, ANC, multi-system connect"),
        ("Corsair Scimitar Elite Mouse","Corsair",6500,12000,"12 side buttons, 26000 DPI, iCUE software"),
        ("ASUS ROG 27\" 1440p 165Hz Monitor","ASUS",22000,55000,"IPS, G-Sync, HDR600, DCI-P3 90%"),
        ("PowerA Enhanced Wireless Controller","PowerA",3500,7000,"Xbox/PC compatible, 30hr battery, mappable buttons"),
        ("Xbox Elite Series 2 Controller","Microsoft",14000,18000,"Adjustable tension thumbsticks, wrap-around rubberised grip"),
        ("Logitech G923 Racing Wheel","Logitech",28000,45000,"TrueForce feedback, pedals, PS5/PC/Xbox"),
    ],
    "Smart Devices": [
        ("Amazon Echo Dot {ver}th Gen","Amazon",3000,6500,"360° sound, Alexa, smart home hub, LED ring"),
        ("Google Nest Hub Max {ver}\"","Google",14000,22000,"Smart display, Duo camera, ambient EQ, Google Assistant"),
        ("Apple HomePod mini","Apple",9000,10000,"S5 chip, 360° audio, Ultra Wideband, Thread networking"),
        ("Ring Video Doorbell Pro {ver}","Ring",8000,18000,"3D motion detection, dual-band WiFi, built-in Alexa"),
        ("Philips Hue White & Colour {type}","Philips",2000,8000,"16M colours, voice control, Zigbee, geofencing"),
        ("TP-Link Kasa Smart Plug {ver}","TP-Link",800,2500,"Energy monitoring, voice control, schedule, away mode"),
        ("Nest Learning Thermostat {ver}rd Gen","Google",18000,28000,"Auto-schedule, energy history, remote control"),
        ("iRobot Roomba j{ver}+","iRobot",35000,65000,"AI-powered navigation, auto empty base, pet fur"),
        ("Xiaomi Robot Vacuum E{ver}","Xiaomi",12000,28000,"LiDAR navigation, 4000Pa suction, mop attachment"),
        ("Eufy Security {cam} Indoor Camera","Eufy",3500,12000,"2K resolution, AI detection, local storage, no fee"),
    ],
    "Fashion": [
        ("Levi's {num} Slim Fit Jeans","Levi's",2500,6000,"Premium denim, slim fit, button fly, 5 pockets"),
        ("Nike Air Max {ver} Sneakers","Nike",6000,18000,"Air cushioning, mesh upper, rubber outsole"),
        ("Adidas Ultraboost {yr} Running Shoes","Adidas",7500,22000,"Boost midsole, Primeknit upper, Continental rubber"),
        ("Puma Essential T-Shirt {pack}-Pack","Puma",800,2500,"100% cotton, crew neck, pre-shrunk fabric"),
        ("Allen Solly Formal Shirt","Allen Solly",1200,4500,"100% cotton, slim fit, spread collar"),
        ("Van Heusen Slim Fit Trousers","Van Heusen",1800,5500,"Wrinkle-free, stretch fabric, flat-front"),
        ("H&M Oversized Hoodie","H&M",1200,3500,"100% cotton, kangaroo pocket, drawstring"),
        ("Zara Floral Midi Dress","Zara",2500,7000,"Floral print, V-neck, short sleeves, invisible zip"),
        ("Fossil Gen {ver} Smartwatch","Fossil",8000,28000,"Wear OS, GPS, heart rate, NFC payments, {mm}mm"),
        ("Ray-Ban Wayfarer Classic Sunglasses","Ray-Ban",5500,15000,"Crystal glass lens, acetate frame, UV400 protection"),
    ],
    "Books": [
        ("Atomic Habits by James Clear","James Clear",350,600,"Build good habits, break bad ones — practical framework"),
        ("The Lean Startup by Eric Ries","Eric Ries",400,650,"Build, measure, learn — startup methodology bible"),
        ("Clean Code by Robert Martin","Robert C. Martin",700,1200,"Software craftsmanship, readable maintainable code"),
        ("Designing Data-Intensive Applications","O'Reilly",1200,2500,"Reliable scalable systems — modern data engineering"),
        ("Deep Learning with Python {ed} Ed","François Chollet",800,1500,"Keras, TensorFlow, neural networks from scratch"),
        ("The Psychology of Money","Morgan Housel",350,550,"Timeless lessons on wealth, greed and happiness"),
        ("Zero to One by Peter Thiel","Peter Thiel",400,650,"Building companies from nothing to something"),
        ("Introduction to Algorithms {ed} Ed","CLRS",1500,3000,"The definitive algorithms textbook — MIT Press"),
        ("The Pragmatic Programmer","Andrew Hunt",800,1400,"Your journey to mastery — timeless dev wisdom"),
        ("Rich Dad Poor Dad","Robert Kiyosaki",300,500,"Financial education — assets vs liabilities"),
    ],
    "Sports": [
        ("Yonex Astrox {ver} Badminton Racket","Yonex",3500,18000,"Carbon graphite, head-heavy balance, 83g"),
        ("Cosco Champions Basketball","Cosco",1200,3500,"Official size, rubber outer, butyl bladder"),
        ("Nivia Storm Football Size {ver}","Nivia",800,2500,"PU outer, latex bladder, FIFA approved"),
        ("Decathlon Trekking Backpack {lit}L","Decathlon",2500,8000,"Ergonomic harness, rain cover, {lit}L capacity"),
        ("Puma Running T-Shirt Dri-Fit","Puma",800,2500,"Moisture-wicking, UPF 40+, reflective details"),
        ("Boldfit Gym Gloves Pro","Boldfit",500,2000,"Anti-slip, wrist support, full-palm protection"),
        ("AURION Treadmill {ver}","AURION",15000,55000,"{speed}kmph max, incline {inc}%, heart rate monitor"),
        ("Strauss Resistance Bands Set","Strauss",600,2500,"5 resistance levels, latex, door anchor included"),
        ("Nivia Knee Guard Sports","Nivia",400,1800,"Neoprene, compression support, anti-slip"),
        ("Li-Ning ABEC Skates {ver}","Li-Ning",2500,8500,"ABEC-7 bearings, aluminium frame, size adjustable"),
    ],
    "Beauty Products": [
        ("Lakme 9 to 5 Foundation {shade}","Lakme",400,900,"Long stay, matte finish, SPF 8, 30ml"),
        ("Maybelline Fit Me Concealer","Maybelline",350,700,"Lightweight, flawless finish, oil-free"),
        ("L'Oreal Paris Hair Mask {type}","L'Oreal",500,1200,"Deep nourishment, 300ml, all hair types"),
        ("Biotique Bio Papaya Face Wash","Biotique",200,450,"Exfoliating, brightening, gentle on skin"),
        ("The Body Shop Tea Tree Oil","The Body Shop",800,1600,"Pure 100% essential oil, blemish control"),
        ("Neutrogena Hydro Boost Gel Cream","Neutrogena",700,1400,"Hyaluronic acid, non-comedogenic, oil-free"),
        ("Plum Grape Seed Bright Glow Face Serum","Plum",700,1200,"Vitamin C, 10% glycolic acid, brightening"),
        ("Forest Essentials Facial Tonic Mist","Forest Essentials",1500,3500,"Ayurvedic, rose water, rejuvenating"),
        ("MAC Studio Fix Powder Plus Foundation","MAC",2500,4500,"SPF 15, matte finish, 25g compact"),
        ("Kiehl's Ultra Facial Moisturiser","Kiehl's",2500,5500,"24hr hydration, squalane, glacial glycoprotein"),
    ],
    "Furniture": [
        ("IKEA KALLAX Shelving Unit {dim}","IKEA",4500,15000,"Versatile storage, {dim}cm, {col} finish"),
        ("Wooden King Size Bed Frame","Wakefit",18000,55000,"Solid sheesham wood, storage box, {col} finish"),
        ("Ergonomic Office Chair {model}","Green Soul",8000,28000,"Lumbar support, adjustable armrests, mesh back"),
        ("L-Shaped Corner Sofa {seats}-Seater","Durian",35000,95000,"Premium fabric, solid wood legs, memory foam"),
        ("Glass-Top Dining Table {seats}-Seater","Pepperfry",12000,45000,"Tempered glass, metal legs, {col} finish"),
        ("Compact Study Table with Bookshelf","Flipkart Furniture",5500,14000,"Engineered wood, cable management, {col}"),
        ("Wardrobe 3-Door with Mirror","Spacewood",18000,55000,"3 shelves, 1 rod, full-length mirror, {col}"),
        ("Coffee Table with Storage","IKEA",4000,12000,"Lift-top, hidden compartment, {col} finish"),
        ("Recliner Sofa Chair","Durian",25000,65000,"360° swivel, footrest, tufted leather look"),
        ("Floating Wall Shelf Set of {num}","Wudore",800,3500,"MDF, {col} finish, {num} shelves, max {kg}kg"),
    ],
    "Home Appliances": [
        ("Samsung {cap}L Front Load Washing Machine","Samsung",28000,85000,"EcoBubble, steam wash, AddWash door, AI wash"),
        ("LG {cap}L Double Door Refrigerator","LG",28000,95000,"Inverter compressor, door cooling+, convertible"),
        ("Whirlpool {cap}L Microwave Oven","Whirlpool",8000,28000,"Convection, grill, 11 autocook menus, {col}"),
        ("Dyson Cyclone V{ver} Cordless Vacuum","Dyson",28000,55000,"Whole machine filtration, up to 60min runtime"),
        ("Philips HD{model} Air Fryer {cap}L","Philips",6000,22000,"TurboStar, digital display, {cap}L, 7 presets"),
        ("Instant Pot Duo {cap}Qt","Instant Pot",6500,18000,"7-in-1, pressure cooker, slow cook, sauté, steam"),
        ("Bajaj {kw}kW Room Heater","Bajaj",1500,6000,"Fan-forced, tip-over protection, {kw}kW"),
        ("Havells {ton} Ton 5 Star AC","Havells",28000,65000,"Inverter, auto clean, PM 2.5 filter, {ton} ton"),
        ("Aquaguard Marvel NXT Water Purifier","Aquaguard",15000,38000,"RO+UV+MTDS, 6.5L tank, mineraliser"),
        ("Prestige Induction Cooktop PIC {ver}","Prestige",2000,8000,"{watt}W, feather touch, auto-off, Indian menu"),
    ],
    "Audio": [
        ("Sony WH-1000XM{ver} Headphones","Sony",18000,38000,"Industry-leading ANC, 30hr battery, LDAC"),
        ("Bose QuietComfort {ver} Earbuds","Bose",22000,32000,"True wireless ANC, 6hr battery, IPX4, Aware Mode"),
        ("Apple AirPods Pro {ver}nd Gen","Apple",20000,28000,"H2 chip, Adaptive Transparency, MagSafe, 6hr"),
        ("JBL Flip {ver} Portable Speaker","JBL",6000,15000,"PartyBoost, IP67, 12hr battery, USB-C charge"),
        ("Marshall Emberton II Portable Speaker","Marshall",10000,18000,"360° sound, IPX7, 30hr battery, Bluetooth 5.1"),
        ("Sennheiser HD {ver} Open-Back","Sennheiser",12000,45000,"Reference-class, velour pads, 300Ω, audiophile"),
        ("Anker Soundcore Liberty {ver} TWS","Anker",3000,7500,"AI ANC, 10hr, IPX5, wireless charging case"),
        ("Boat Airdopes {ver}","Boat",1200,4000,"ENx ENC, 50hr total, BEAST mode, IPX5"),
        ("Harman Kardon Aura Studio {ver}","Harman",15000,32000,"Omnidirectional sound, ambient light, Bluetooth"),
        ("Bowers & Wilkins Pi{ver} Earbuds","B&W",18000,28000,"aptX Adaptive, 4-mic array, 5hr + 19hr case"),
    ],
    "Office": [
        ("HP OfficeJet Pro {ver} Printer","HP",8000,28000,"All-in-one, WiFi, duplex, 22ppm, ink-efficient"),
        ("Canon PIXMA {model} Photo Printer","Canon",6000,22000,"6-colour system, borderless A4, wireless"),
        ("Dell P{ver}H 24\" USB-C Monitor","Dell",18000,45000,"IPS, 4K, USB-C 90W, height/tilt/pivot adjust"),
        ("3M Privacy Screen Filter {size}\"","3M",2500,8000,"Blocks side views, reduces glare, anti-reflective"),
        ("Fellowes {model} Laminator","Fellowes",3500,12000,"Auto-jam release, 4 temp settings, A4"),
        ("Deli {cap} Pages Stapler","Deli",500,2500,"Metal body, jam-proof, auto-reset, silver"),
        ("Luxor Premium Executive Chair","Luxor",12000,35000,"High-back, lumbar support, PU leather, tilt lock"),
        ("Classmate Interleaved Notebook {pages}P","Classmate",120,350,"Hard cover, 70 GSM, single-line ruling"),
        ("Pentel EnerGel {col} Gel Pen 12pk","Pentel",350,900,"0.7mm, smooth flow, {col}, refillable"),
        ("Faber-Castell {count} Piece Art Set","Faber-Castell",800,3500,"Graphite pencils, colour pencils, sketching set"),
    ],
    "Toys": [
        ("LEGO Technic {model} {pieces}pcs","LEGO",2500,18000,"{pieces} pieces, age 10+, authentic model building"),
        ("Hot Wheels {count}-Car Gift Pack","Hot Wheels",400,1500,"Die-cast metal, 1:64 scale, {theme} edition"),
        ("Barbie Dreamhouse Playset","Mattel",5000,12000,"3 floors, 70+ accessories, elevator, pool, garage"),
        ("Nerf Elite {model} Blaster","Nerf",1500,4500,"Motorised, {darts} darts, slam fire, 27m range"),
        ("Play-Doh Kitchen {set} Set","Hasbro",600,2500,"{count} colours, moulds, activity guide"),
        ("Funskool {model} Board Game","Funskool",600,2500,"{players} players, age {age}+, family entertainment"),
        ("Crayola {count} Crayons Tin","Crayola",350,1500,"Vibrant, non-toxic, sharp tip, gift tin"),
        ("Toddler Activity Cube {theme}","Playgro",1500,5500,"6 activities, sensory development, BPA-free"),
        ("Remote Control Car {model}","Maisto",1500,8500,"{speed}kmph, {range}m range, rechargeable, 4WD"),
        ("Doctor Kit Playset {count}-Piece","Learning Resources",800,2500,"Real-feel tools, {count} pieces, ages 3+"),
    ],
    "Health": [
        ("Himalaya {product} Tablets {count}","Himalaya",250,1200,"Ayurvedic, clinically tested, vegetarian capsule"),
        ("Optimum Nutrition Gold Standard Whey {kg}kg","ON",2500,8000,"24g protein, 5.5g BCAAs, {flavour} flavour"),
        ("MuscleBlaze Biozyme Whey {kg}kg","MuscleBlaze",1800,5500,"{protein}g protein, 7.4g EAA, enhanced absorption"),
        ("Omron BP {model} Blood Pressure Monitor","Omron",2000,8000,"Clinically validated, IntelliWrap cuff, irregular heartbeat"),
        ("Dr. Morepen BG-03 Glucometer","Dr. Morepen",800,2200,"5-second result, 50 strips included, no coding"),
        ("Wellbeing Nutrition Melts D3+K2","Wellbeing Nutrition",700,1500,"Nano-strip, vegan, cholecalciferol 2000IU"),
        ("Patanjali Ashwagandha Capsules {count}","Patanjali",200,600,"Pure extract, stress relief, energy, immunity"),
        ("Beurer PM {ver} Pulse Oximeter","Beurer",1500,4500,"SpO2, pulse rate, PI, OLED display, pouch"),
        ("Lifelong LLM27 Pedometer","Lifelong",800,3500,"Step counter, calorie counter, distance, clock"),
        ("Boldfit Pre-Workout {flavour} {size}g","Boldfit",900,2500,"Caffeine 250mg, B-alanine, creatine, 30 servings"),
    ],
    "Cameras": [
        ("Sony Alpha ZV-E{ver} Mirrorless","Sony",55000,140000,"{mp}MP, 4K video, IBIS, vari-angle screen, APS-C"),
        ("Canon EOS {ver}D Mark II","Canon",65000,185000,"{mp}MP, dual pixel AF, 4K, weather-sealed, 10fps"),
        ("Nikon Z{ver} Mirrorless","Nikon",70000,200000,"{mp}MP, Z-mount, 4K60, subject detection, {fps}fps"),
        ("Fujifilm X-T{ver}","Fujifilm",75000,145000,"{mp}MP, film simulations, retro dial controls, 4K"),
        ("GoPro Hero {ver} Black","GoPro",35000,55000,"5.3K60, HyperSmooth 6.0, max lens mod, 27MP"),
        ("DJI Osmo Action {ver}","DJI",25000,40000,"4K120, dual screens, RockSteady 3.0, 10m waterproof"),
        ("Canon RF {mm}mm f/{ap} STM Lens","Canon",18000,65000,"Prime lens, STM autofocus, compact, sharp"),
        ("Sony FE {mm}mm f/{ap} G Master","Sony",55000,185000,"G Master, Nano AR coating, 11-blade aperture"),
        ("Manfrotto Compact Action Tripod","Manfrotto",4500,12000,"Fluid video head, 1.7kg payload, quick release"),
        ("Lowepro ProTactic BP {cap}L Bag","Lowepro",5000,18000,"Hardside shell, all-weather, customisable dividers"),
    ],
}

# ═══════════════════════════════════════════════════════════
#  CUSTOMERS  (30 demo customers)
# ═══════════════════════════════════════════════════════════
CUSTOMERS = [
    ("techie_ravi","ravi_tech@demo.com","Ravi Kumar"),
    ("bargain_priya","priya_shop@demo.com","Priya Sharma"),
    ("gadget_arjun","arjun_g@demo.com","Arjun Reddy"),
    ("fashion_neha","neha_f@demo.com","Neha Patel"),
    ("bookworm_amit","amit_b@demo.com","Amit Singh"),
    ("fitness_kavya","kavya_fit@demo.com","Kavya Nair"),
    ("gamer_rohit","rohit_g@demo.com","Rohit Verma"),
    ("beauty_ananya","ananya_b@demo.com","Ananya Das"),
    ("home_suresh","suresh_h@demo.com","Suresh Pillai"),
    ("office_meena","meena_o@demo.com","Meena Joshi"),
    ("student_deepak","deepak_s@demo.com","Deepak Rao"),
    ("parent_kiran","kiran_p@demo.com","Kiran Menon"),
    ("sports_akash","akash_sp@demo.com","Akash Gupta"),
    ("audio_nikhil","nikhil_a@demo.com","Nikhil Iyer"),
    ("photo_smita","smita_ph@demo.com","Smita Patil"),
    ("health_rajesh","rajesh_h@demo.com","Rajesh Kaur"),
    ("casual_divya","divya_c@demo.com","Divya Khanna"),
    ("budget_manoj","manoj_bud@demo.com","Manoj Tiwari"),
    ("premium_sanya","sanya_pr@demo.com","Sanya Bhatt"),
    ("frequent_vimal","vimal_fr@demo.com","Vimal Choudhary"),
    ("explorer_tanya","tanya_ex@demo.com","Tanya Bose"),
    ("gifter_rakesh","rakesh_gi@demo.com","Rakesh Shah"),
    ("minimalist_pooja","pooja_min@demo.com","Pooja Agarwal"),
    ("deal_hunter_arun","arun_deal@demo.com","Arun Prasad"),
    ("loyalty_sunita","sunita_lo@demo.com","Sunita Mukherjee"),
    ("weekend_harish","harish_we@demo.com","Harish Nambiar"),
    ("impulse_shreya","shreya_im@demo.com","Shreya Saxena"),
    ("researcher_vivek","vivek_re@demo.com","Vivek Rastogi"),
    ("gifter2_latika","latika_gi@demo.com","Latika Choudhary"),
    ("techie2_rishab","rishab_t@demo.com","Rishab Malhotra"),
]

# ═══════════════════════════════════════════════════════════
#  HELPERS
# ═══════════════════════════════════════════════════════════
def gen_product_id():
    return f"MKT-{str(uuid.uuid4())[:8].upper()}"

def pick_img(category: str, idx: int) -> str:
    # Use category-relevant Unsplash photos
    cat_imgs = {
        "Electronics":    ["tech","electronics","gadget","computer","monitor"],
        "Laptops":        ["laptop","notebook computer","macbook"],
        "Mobiles":        ["smartphone","mobile phone","iphone"],
        "Gaming":         ["gaming","video game","controller"],
        "Smart Devices":  ["smart home","iot","alexa","speaker"],
        "Fashion":        ["fashion","clothing","style","shoes"],
        "Books":          ["book","reading","library","study"],
        "Sports":         ["sports","fitness","gym","running"],
        "Beauty Products":["beauty","skincare","makeup","cosmetics"],
        "Furniture":      ["furniture","interior","sofa","bedroom"],
        "Home Appliances":["appliance","kitchen","cooking","oven"],
        "Audio":          ["headphones","speaker","music","audio"],
        "Office":         ["office","desk","printer","workspace"],
        "Toys":           ["toy","children","play","lego"],
        "Health":         ["health","medicine","fitness","wellness"],
        "Cameras":        ["camera","photography","lens","photo"],
    }
    keywords = cat_imgs.get(category, ["product"])
    kw = random.choice(keywords).replace(" ", "%20")
    seed_val = idx * 97 + random.randint(1, 999)
    return f"https://source.unsplash.com/400x400/?{kw}&sig={seed_val}"

def make_product(template, seller_id, category, idx):
    """Generate one product from a template tuple."""
    name_tmpl, brand, low, high, desc_tmpl = template

    # Fill template variables with random values
    replacements = {
        "{size}": random.choice(["43","50","55","65","75"]),
        "{ver}": random.choice(["2","3","4","5","6","7","8","9","10","11","12"]),
        "{gen}": random.choice(["9","11","12","13"]),
        "{ram}": random.choice(["8","12","16","32"]),
        "{ssd}": random.choice(["256","512","1024"]),
        "{cap}": random.choice(["5","6","7","8","9","10","14","19","22","26","500","5000","10000","20000"]),
        "{model}": random.choice(["Pro","Elite","Plus","Max","Ultra","X","S","Z","Neo"]),
        "{speed}": random.choice(["300","450","600","1200","2400"]),
        "{mp}": random.choice(["24","33","42","45","50","61"]),
        "{fps}": random.choice(["14","20","30"]),
        "{mm}": random.choice(["24","35","50","85","100","135","200"]),
        "{ap}": random.choice(["1.4","1.8","2.0","2.8","4.0"]),
        "{dim}": random.choice(["77x77","147x147","102x42","112x82"]),
        "{col}": random.choice(["White","Walnut","Oak","Black","Grey","Beige"]),
        "{seats}": random.choice(["4","6","8"]),
        "{num}": random.choice(["3","4","5","6"]),
        "{kg}": random.choice(["5","8","10","15"]),
        "{pieces}": random.choice(["42","128","248","512","924","1580"]),
        "{count}": random.choice(["10","12","20","24","30","48","60","100","120"]),
        "{players}": random.choice(["2","4","6"]),
        "{age}": random.choice(["5","6","8","10","12"]),
        "{theme}": random.choice(["Speed","Nature","City","Adventure"]),
        "{darts}": random.choice(["16","24","36","40"]),
        "{set}": random.choice(["Noodle","Pizza","Cupcake","Pretzel"]),
        "{range}": random.choice(["20","30","50","100"]),
        "{tone}": random.choice(["N20","W20","W30","C35","C45"]),
        "{lit}": random.choice(["20","30","40","50","65"]),
        "{tone2}": random.choice(["Beige","Brown","Honey"]),
        "{kw}": random.choice(["1.5","2","3"]),
        "{ton}": random.choice(["1.0","1.5","2.0"]),
        "{watt}": random.choice(["1000","1500","2000","2500","3000"]),
        "{pages}": random.choice(["160","200","240","320"]),
        "{flavour}": random.choice(["Chocolate","Vanilla","Strawberry","Mango","Cookies & Cream"]),
        "{kg2}": random.choice(["1","2","4"]),
        "{protein}": random.choice(["25","27","30","32"]),
        "{product}": random.choice(["Ashwagandha","Triphala","Brahmi","Shallaki","Gymnema"]),
        "{shade}": random.choice(["W20","N15","W30","C25","N10"]),
        "{type}": random.choice(["Nourishing","Repairing","Moisturising","Colour-Protect"]),
        "{ed}": random.choice(["2nd","3rd","4th"]),
        "{yr}": str(random.choice([2022,2023,2024])),
        "{cam}": random.choice(["Solo","Duo","Pan&Tilt"]),
        "{inc}": random.choice(["12","15","18"]),
        "{num2}": random.choice(["2","3","4","5"]),
    }
    name = name_tmpl
    desc = desc_tmpl
    for k, v in replacements.items():
        name = name.replace(k, v)
        desc = desc.replace(k, v)

    # Make name unique by adding a suffix
    suffix = random.choice(["","(2024)"," Edition"," Special","- New"," Pro","- Refurbished",""])
    name = f"{name}{suffix}".strip()[:250]

    price = round(random.uniform(low, high), -1)  # round to nearest 10
    original_price = round(price * random.uniform(1.1, 1.4), -1)
    discount = round((original_price - price) / original_price * 100, 1)
    rating = round(random.uniform(3.2, 4.9), 1)
    reviews = random.randint(10, 8500)
    inventory = random.randint(5, 500)
    popularity = round(random.uniform(20, 95), 1)

    tags = [category.lower(), brand.lower(), "india", "2024"]

    return Product(
        product_id=gen_product_id(),
        name=name,
        brand=brand,
        description=f"{desc}. Trusted by thousands of buyers across India. Comes with manufacturer warranty.",
        category=category,
        subcategory=category,
        price=price,
        original_price=original_price,
        discount_percent=discount,
        rating=rating,
        reviews_count=reviews,
        image_url=pick_img(category, idx),
        tags=tags,
        specifications={"brand": brand, "category": category, "year": "2024"},
        inventory_count=inventory,
        popularity_score=popularity,
        is_active=True,
        is_featured=random.random() < 0.08,
        is_trending=random.random() < 0.12,
        seller_id=seller_id,
    )


# ═══════════════════════════════════════════════════════════
#  MAIN SEED LOGIC
# ═══════════════════════════════════════════════════════════
def main():
    db = SessionLocal()

    p("="*65, "b")
    p("  AI Shopieee — Marketplace Seed Script", "w")
    p("="*65, "b")

    # ── 1. Create 15 sellers ──────────────────────────────────────
    p("\n[1/4] Creating 15 sellers...", "y")
    seller_objects = []

    for i, s in enumerate(SELLERS, 1):
        existing = db.query(User).filter(User.email == s["email"]).first()
        if existing:
            p(f"  {i:02d}. {s['business_name']} already exists — skipping", "c")
            seller_objects.append(existing)
            continue

        user = User(
            email=s["email"],
            username=s["username"],
            full_name=s["full_name"],
            hashed_password=hash_password("Seller@1234"),
            role="seller",
            business_name=s["business_name"],
            business_description=s["business_description"],
        )
        db.add(user)
        db.flush()
        seller_objects.append(user)
        p(f"  {i:02d}. Created seller: {s['business_name']} (ID {user.id})", "g")

    db.commit()

    # ── 2. Create 100 products per seller ─────────────────────────
    p("\n[2/4] Creating 100 products per seller (1500 total)...", "y")

    all_new_product_ids = []
    total_created = 0

    for seller, s_def in zip(seller_objects, SELLERS):
        # Check how many products this seller already has
        existing_count = db.query(Product).filter(Product.seller_id == seller.id).count()
        if existing_count >= 90:
            p(f"  {s_def['business_name']}: already has {existing_count} products — skipping", "c")
            continue

        categories = s_def["categories"]
        products_per_cat = 100 // len(categories)
        leftover = 100 - products_per_cat * len(categories)

        seller_prods = []
        prod_idx = 0

        for ci, cat in enumerate(categories):
            # Get templates for this category (fall back to Electronics if not found)
            templates = PRODUCT_TEMPLATES.get(cat, PRODUCT_TEMPLATES["Electronics"])

            n = products_per_cat + (leftover if ci == 0 else 0)

            for j in range(n):
                tmpl = templates[j % len(templates)]
                prod = make_product(tmpl, seller.id, cat, prod_idx)
                db.add(prod)
                seller_prods.append(prod)
                prod_idx += 1

        db.flush()
        for prod in seller_prods:
            all_new_product_ids.append(prod.id)

        total_created += len(seller_prods)
        p(f"  {s_def['business_name']}: +{len(seller_prods)} products across {categories}", "g")

    db.commit()
    p(f"  Total new products created: {total_created}", "g")

    # ── 3. Create 30 customers ────────────────────────────────────
    p("\n[3/4] Creating 30 demo customers...", "y")
    customer_objects = []

    for i, (uname, email, fname) in enumerate(CUSTOMERS, 1):
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            customer_objects.append(existing)
            continue
        user = User(
            email=email, username=uname, full_name=fname,
            hashed_password=hash_password("Customer@1234"),
            role="customer",
        )
        db.add(user)
        db.flush()
        customer_objects.append(user)
        if i % 10 == 0:
            p(f"  Created {i} customers so far...", "c")

    db.commit()
    p(f"  Total customers available: {len(customer_objects)}", "g")

    # ── 4. Simulate realistic purchases & behavior ─────────────────
    p("\n[4/4] Simulating customer interactions across all sellers...", "y")

    # Get all seller products per seller
    seller_products = {}
    for seller, s_def in zip(seller_objects, SELLERS):
        prods = db.query(Product.id, Product.price).filter(
            Product.seller_id == seller.id, Product.is_active == True
        ).limit(80).all()
        if prods:
            seller_products[seller.id] = prods

    total_orders = 0
    total_behaviors = 0

    # Give each customer a "preference profile"
    for ci, customer in enumerate(customer_objects):
        # Each customer interacts with 2-3 sellers (realistic cross-seller shopping)
        num_sellers_to_visit = random.randint(2, 4)
        sellers_to_visit = random.sample(list(seller_products.keys()),
                                          min(num_sellers_to_visit, len(seller_products)))

        for seller_id in sellers_to_visit:
            prods = seller_products[seller_id]
            if not prods:
                continue

            # View 3-8 products from this seller
            view_count = random.randint(3, 8)
            viewed_prods = random.sample(prods, min(view_count, len(prods)))

            for prod_id, prod_price in viewed_prods:
                days_ago = random.randint(0, 30)
                ts = datetime.utcnow() - timedelta(
                    days=days_ago, hours=random.randint(0, 23),
                    minutes=random.randint(0, 59)
                )
                db.add(UserBehavior(
                    user_id=customer.id, product_id=prod_id,
                    action="view", timestamp=ts
                ))
                total_behaviors += 1

            # Add 1-2 to cart (from viewed)
            cart_count = random.randint(1, min(2, len(viewed_prods)))
            cart_prods = random.sample(viewed_prods, cart_count)

            for prod_id, prod_price in cart_prods:
                ts = datetime.utcnow() - timedelta(days=random.randint(0, 15),
                                                    hours=random.randint(0, 23))
                db.add(UserBehavior(
                    user_id=customer.id, product_id=prod_id,
                    action="add_to_cart", timestamp=ts
                ))
                total_behaviors += 1

            # 70% chance of purchasing at least 1 item
            if random.random() < 0.70 and cart_prods:
                buy_prods = random.sample(cart_prods, random.randint(1, len(cart_prods)))

                order_total = sum(pp for _, pp in buy_prods)
                order_num = f"ORD-{str(uuid.uuid4())[:8].upper()}"
                order_ts = datetime.utcnow() - timedelta(days=random.randint(0, 20),
                                                          hours=random.randint(0, 23))

                order = Order(
                    user_id=customer.id,
                    order_number=order_num,
                    status=random.choice(["confirmed","shipped","delivered","pending"]),
                    total_amount=float(order_total),
                    shipping_address=f"{customer.full_name}, Demo Address, Hyderabad - 500001",
                    payment_method=random.choice(["upi","card","cod","netbanking"]),
                    payment_status="paid",
                    created_at=order_ts,
                )
                db.add(order)
                db.flush()

                for prod_id, prod_price in buy_prods:
                    qty = random.randint(1, 2)
                    db.add(OrderItem(
                        order_id=order.id, product_id=prod_id,
                        quantity=qty,
                        unit_price=float(prod_price),
                        total_price=float(prod_price) * qty,
                    ))
                    db.add(UserBehavior(
                        user_id=customer.id, product_id=prod_id,
                        action="purchase",
                        timestamp=order_ts
                    ))
                    total_behaviors += 1

                total_orders += 1

        if (ci + 1) % 10 == 0:
            db.commit()
            p(f"  Processed {ci+1}/{len(customer_objects)} customers...", "c")

    db.commit()

    # ── Final summary ─────────────────────────────────────────────
    total_prods = db.query(Product).filter(Product.is_active == True).count()
    total_users = db.query(User).count()
    total_sellers = db.query(User).filter(User.role == "seller").count()
    total_customers = db.query(User).filter(User.role == "customer").count()
    total_ord = db.query(Order).count()
    total_beh = db.query(UserBehavior).count()

    p("\n" + "="*65, "b")
    p("  SEED COMPLETE!", "w")
    p("="*65, "b")
    p(f"  Products in DB     : {total_prods:,}", "g")
    p(f"  Sellers            : {total_sellers}", "g")
    p(f"  Customers          : {total_customers}", "g")
    p(f"  Total Users        : {total_users}", "g")
    p(f"  Total Orders       : {total_ord}", "g")
    p(f"  Behavior Records   : {total_beh:,}", "g")
    p(f"  New behaviors added: {total_behaviors:,}", "c")
    p(f"  New orders added   : {total_orders}", "c")
    p("="*65, "b")

    p("\n  NEXT STEPS:", "y")
    p("  1. Restart backend — new products will appear in the store", "c")
    p("  2. Run: POST /api/admin/index-products to update ChromaDB", "c")
    p("  3. Open /admin — see all 15 sellers in the Sellers table", "c")
    p("  4. Open /seller — try the 'Add Product' feature", "c")

    db.close()

if __name__ == "__main__":
    main()
