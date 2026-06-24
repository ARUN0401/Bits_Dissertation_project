"""
Generate 5000+ realistic Amazon-like product dataset.
Covers 12 categories with authentic product names, descriptions, and specs.
"""

import json
import random
import uuid
from pathlib import Path

from faker import Faker

fake = Faker("en_IN")
random.seed(42)

OUTPUT_DIR = Path(__file__).parent.parent / "data"
OUTPUT_DIR.mkdir(exist_ok=True)

# ─── Product Templates ────────────────────────────────────────────────────────

PRODUCTS_DB = {
    "Electronics": {
        "brands": ["Sony", "Samsung", "LG", "Panasonic", "Philips", "Bose", "JBL", "Boat", "Realme", "OnePlus"],
        "templates": [
            {
                "name": "{brand} {model} 4K OLED Smart TV {size}\"",
                "models": ["OLED A80J", "QLED Q80B", "NanoCell 90", "OLED evo G2", "Ambilight 7600"],
                "sizes": ["43", "50", "55", "65", "75"],
                "price_range": (35000, 350000),
                "specs": {"Resolution": "4K Ultra HD", "HDR": "Dolby Vision", "Refresh Rate": "120Hz", "Smart OS": "Android TV"},
                "tags": ["4k", "smart tv", "oled", "hdr"],
            },
            {
                "name": "{brand} {model} Wireless Noise-Cancelling Headphones",
                "models": ["WH-1000XM5", "QC45", "AirPods Max", "Momentum 4", "Elite 85h"],
                "sizes": [""],
                "price_range": (3000, 35000),
                "specs": {"ANC": "Yes", "Battery": "30 hours", "Connectivity": "Bluetooth 5.2", "Driver": "40mm"},
                "tags": ["headphones", "anc", "wireless", "bluetooth"],
            },
            {
                "name": "{brand} {model} Portable Bluetooth Speaker",
                "models": ["Charge 5", "Flip 6", "SRS-XB43", "Xtreme 3", "Soundlink Max"],
                "sizes": [""],
                "price_range": (2000, 20000),
                "specs": {"Battery": "20 hours", "Waterproof": "IPX7", "Connectivity": "Bluetooth 5.1", "Power": "30W"},
                "tags": ["speaker", "bluetooth", "portable", "waterproof"],
            },
        ],
    },
    "Mobiles": {
        "brands": ["Samsung", "Apple", "OnePlus", "Xiaomi", "Realme", "Oppo", "Vivo", "iQOO", "Nothing", "Poco"],
        "templates": [
            {
                "name": "{brand} {model} 5G Smartphone",
                "models": ["Galaxy S24 Ultra", "iPhone 15 Pro", "11 Pro", "13 Pro", "GT 5 Pro",
                           "Find X7", "V30", "12 Pro", "Phone 2a", "X6 Pro"],
                "sizes": [""],
                "price_range": (8000, 150000),
                "specs": {"RAM": "12GB", "Storage": "256GB", "Camera": "50MP + 12MP + 10MP",
                          "Battery": "5000mAh", "Processor": "Snapdragon 8 Gen 3", "Display": "6.7\" AMOLED 120Hz"},
                "tags": ["5g", "smartphone", "amoled", "fast charging"],
            },
        ],
    },
    "Laptops": {
        "brands": ["Dell", "HP", "Lenovo", "Asus", "Acer", "Apple", "MSI", "Razer", "LG", "Microsoft"],
        "templates": [
            {
                "name": "{brand} {model} Laptop {ram}GB RAM {storage}GB SSD",
                "models": ["XPS 15", "Spectre x360", "ThinkPad X1 Carbon", "ZenBook Pro", "Swift X",
                           "MacBook Pro M3", "Raider GE78", "Blade 15", "Gram 16", "Surface Laptop 5"],
                "sizes": [""],
                "price_range": (35000, 250000),
                "specs": {"Processor": "Intel Core i7 13th Gen", "GPU": "NVIDIA RTX 4060",
                          "Display": "15.6\" FHD IPS 144Hz", "OS": "Windows 11"},
                "tags": ["laptop", "ssd", "windows", "ultrabook"],
                "variants": {"ram": [8, 16, 32, 64], "storage": [256, 512, 1024]},
            },
            {
                "name": "{brand} {model} Gaming Laptop RTX {gpu}",
                "models": ["Omen 16", "Legion 5 Pro", "ROG Strix G16", "Predator Helios", "GE76 Raider"],
                "sizes": [""],
                "price_range": (65000, 350000),
                "specs": {"Processor": "Intel Core i9", "RAM": "32GB DDR5", "Display": "16\" QHD 240Hz",
                          "Cooling": "Vapor Chamber", "OS": "Windows 11 Home"},
                "tags": ["gaming laptop", "rtx", "high refresh rate", "gaming"],
                "variants": {"gpu": ["4060", "4070", "4080", "4090"]},
            },
        ],
    },
    "Fashion": {
        "brands": ["Nike", "Adidas", "Puma", "Levi's", "H&M", "Zara", "Allen Solly", "Arrow", "Peter England", "Wrangler"],
        "templates": [
            {
                "name": "{brand} {model} {gender} {type}",
                "models": ["Classic", "Premium", "Essential", "Sport", "Casual", "Formal", "Heritage", "Urban"],
                "sizes": [""],
                "price_range": (499, 8999),
                "specs": {"Material": "100% Cotton", "Fit": "Regular Fit", "Care": "Machine Wash"},
                "tags": ["fashion", "clothing", "casual"],
                "variants": {
                    "gender": ["Men's", "Women's"],
                    "type": ["T-Shirt", "Polo Shirt", "Formal Shirt", "Jeans", "Chinos", "Jacket", "Hoodie"],
                },
            },
            {
                "name": "{brand} {model} Running Shoes",
                "models": ["Air Max", "UltraBoost", "React Infinity", "FreshFoam", "Gel-Nimbus"],
                "sizes": [""],
                "price_range": (2999, 18999),
                "specs": {"Upper": "Mesh", "Sole": "Rubber", "Drop": "10mm", "Weight": "280g"},
                "tags": ["shoes", "running", "sports footwear", "athletic"],
            },
        ],
    },
    "Home Appliances": {
        "brands": ["LG", "Samsung", "Whirlpool", "IFB", "Haier", "Godrej", "Bosch", "Siemens", "Voltas", "Blue Star"],
        "templates": [
            {
                "name": "{brand} {capacity}L {type} Refrigerator Frost Free",
                "models": [""],
                "sizes": [""],
                "price_range": (20000, 120000),
                "specs": {"Energy Rating": "5 Star", "Compressor": "Inverter", "Warranty": "10 Years"},
                "tags": ["refrigerator", "frost free", "energy saving", "kitchen"],
                "variants": {
                    "capacity": [215, 260, 335, 415, 516, 630],
                    "type": ["Double Door", "Side-by-Side", "French Door", "Triple Door"],
                },
            },
            {
                "name": "{brand} {capacity}kg Front Load Washing Machine",
                "models": [""],
                "sizes": [""],
                "price_range": (25000, 95000),
                "specs": {"RPM": "1400", "Programs": "16", "Energy Rating": "5 Star", "Steam": "Yes"},
                "tags": ["washing machine", "front load", "inverter", "home appliance"],
                "variants": {"capacity": [6, 7, 8, 9, 10, 12]},
            },
        ],
    },
    "Books": {
        "brands": ["Penguin", "HarperCollins", "Oxford", "McGraw-Hill", "Pearson", "Arihant", "S. Chand", "Wiley", "O'Reilly", "Packt"],
        "templates": [
            {
                "name": "{model} — {subject}",
                "models": ["Mastering", "Complete Guide to", "Introduction to", "Deep Dive into",
                           "Practical", "The Art of", "Hands-On", "Learning", "Python for", "Pro"],
                "sizes": [""],
                "price_range": (299, 4999),
                "specs": {"Pages": "450", "Language": "English", "Edition": "Latest"},
                "tags": ["book", "education", "learning"],
                "variants": {
                    "subject": ["Machine Learning", "Deep Learning", "Data Science", "Python",
                                "System Design", "Algorithms", "Cloud Computing", "DevOps",
                                "Artificial Intelligence", "Natural Language Processing"],
                },
            },
        ],
    },
    "Gaming": {
        "brands": ["Sony", "Microsoft", "Nintendo", "Razer", "Logitech", "SteelSeries", "Corsair", "HyperX", "Asus ROG", "MSI"],
        "templates": [
            {
                "name": "{brand} {model} Gaming {type}",
                "models": ["Pro X", "BlackWidow V4", "G Pro X", "Arctis Nova", "Huntsman V3", "DeathAdder V3"],
                "sizes": [""],
                "price_range": (1499, 25000),
                "specs": {"Switch": "Mechanical", "RGB": "Yes", "DPI": "25600", "Polling Rate": "8000Hz"},
                "tags": ["gaming", "peripheral", "rgb", "mechanical"],
                "variants": {
                    "type": ["Keyboard", "Mouse", "Headset", "Controller", "Mousepad", "Chair"],
                },
            },
            {
                "name": "PlayStation 5 {model}",
                "models": ["Disc Edition", "Digital Edition", "Slim", "Pro"],
                "sizes": [""],
                "price_range": (45000, 70000),
                "specs": {"CPU": "AMD Zen 2 3.5GHz", "GPU": "10.3 TFLOPS", "Storage": "825GB SSD",
                          "Resolution": "4K/8K", "FPS": "120fps"},
                "tags": ["playstation", "console", "gaming", "ps5"],
            },
        ],
    },
    "Sports": {
        "brands": ["Yonex", "Cosco", "SG", "Nivia", "Adidas", "Nike", "Decathlon", "Li-Ning", "Victor", "Wilson"],
        "templates": [
            {
                "name": "{brand} {model} {sport} {type}",
                "models": ["Pro", "Elite", "Premium", "Ultra", "Tournament", "Champion", "Classic"],
                "sizes": [""],
                "price_range": (499, 15000),
                "specs": {"Material": "Carbon Fiber", "Weight": "85g", "String Tension": "22-30 lbs"},
                "tags": ["sports", "fitness", "outdoor"],
                "variants": {
                    "sport": ["Badminton", "Cricket", "Football", "Tennis", "Table Tennis"],
                    "type": ["Racket", "Bat", "Ball", "Shoes", "Kit"],
                },
            },
        ],
    },
    "Smart Devices": {
        "brands": ["Amazon", "Google", "Apple", "Samsung", "Fitbit", "Garmin", "Xiaomi", "Noise", "boAt", "Fire-Boltt"],
        "templates": [
            {
                "name": "{brand} {model} Smartwatch",
                "models": ["Watch Ultra 2", "Pixel Watch 2", "Galaxy Watch 6", "Series 9",
                           "Fenix 7X", "Mi Watch", "ColorFit Pro 5", "Nirvana"],
                "sizes": [""],
                "price_range": (1999, 85000),
                "specs": {"Battery": "7 days", "Water Resistance": "ATM5", "GPS": "Built-in",
                          "Health": "Heart Rate, SpO2, Stress", "Display": "AMOLED"},
                "tags": ["smartwatch", "fitness tracker", "health monitor", "wearable"],
            },
            {
                "name": "{brand} {model} True Wireless Earbuds",
                "models": ["AirPods Pro 2", "Galaxy Buds 2 Pro", "FreeBuds Pro 3", "WF-1000XM5",
                           "Pixel Buds Pro", "Airdopes 411", "Earbuds 4 ANC"],
                "sizes": [""],
                "price_range": (999, 28000),
                "specs": {"ANC": "Yes", "Battery": "8 hours (32 case)", "Water": "IPX4",
                          "Driver": "11mm", "Codec": "LDAC"},
                "tags": ["earbuds", "tws", "anc", "wireless"],
            },
        ],
    },
    "Beauty Products": {
        "brands": ["L'Oreal", "Maybelline", "MAC", "Lakme", "Nykaa", "Mamaearth", "Dot & Key", "Minimalist", "The Ordinary", "Plum"],
        "templates": [
            {
                "name": "{brand} {model} {type}",
                "models": ["Pro", "Ultra", "Advanced", "Expert", "Revitalift", "Skin Naturals", "Pure"],
                "sizes": [""],
                "price_range": (299, 5999),
                "specs": {"Volume": "50ml", "Skin Type": "All", "SPF": "30+"},
                "tags": ["skincare", "beauty", "moisturizer"],
                "variants": {
                    "type": ["Face Wash", "Moisturizer", "Sunscreen", "Serum", "Toner",
                             "Foundation", "Lipstick", "Mascara", "Eye Shadow", "Perfume"],
                },
            },
        ],
    },
    "Grocery": {
        "brands": ["Tata", "Amul", "Nestle", "Britannia", "ITC", "Haldiram's", "MTR", "Organic India", "24 Mantra", "Nature's Basket"],
        "templates": [
            {
                "name": "{brand} {model} {type} {weight}",
                "models": ["Premium", "Gold", "Classic", "Organic", "Natural", "Fresh"],
                "sizes": [""],
                "price_range": (50, 999),
                "specs": {"Net Weight": "500g", "Shelf Life": "12 months", "Organic": "Yes"},
                "tags": ["grocery", "food", "organic", "kitchen"],
                "variants": {
                    "type": ["Basmati Rice", "Atta", "Dal", "Cooking Oil", "Spices", "Tea",
                             "Coffee", "Honey", "Oats", "Muesli"],
                    "weight": ["500g", "1kg", "2kg", "5kg"],
                },
            },
        ],
    },
    "Furniture": {
        "brands": ["IKEA", "Durian", "Godrej Interio", "Nilkamal", "HomeTown", "Urban Ladder", "Pepperfry", "WoodenStreet", "Featherlite", "Stanley"],
        "templates": [
            {
                "name": "{brand} {model} {type} {material}",
                "models": ["Classic", "Modern", "Premium", "Executive", "Luxe", "Compact", "Convertible"],
                "sizes": [""],
                "price_range": (3999, 150000),
                "specs": {"Material": "Solid Wood", "Assembly": "Required", "Warranty": "5 Years"},
                "tags": ["furniture", "home decor", "wood"],
                "variants": {
                    "type": ["3-Seater Sofa", "Coffee Table", "Queen Bed", "Study Table",
                             "Wardrobe", "Bookshelf", "Dining Set", "Office Chair"],
                    "material": ["Teak Wood", "Sheesham Wood", "MDF", "Metal Frame"],
                },
            },
        ],
    },
}

PRODUCT_IMAGE_URLS = {
    "Electronics": [
        "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=400",
        "https://images.unsplash.com/photo-1585792180666-f7347c490ee2?w=400",
        "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400",
    ],
    "Mobiles": [
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400",
        "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400",
        "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=400",
    ],
    "Laptops": [
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400",
        "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=400",
        "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=400",
    ],
    "Fashion": [
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
        "https://images.unsplash.com/photo-1556906781-9a414e2a9c86?w=400",
    ],
    "Home Appliances": [
        "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400",
        "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=400",
    ],
    "Books": [
        "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400",
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
    ],
    "Gaming": [
        "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=400",
        "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=400",
    ],
    "Sports": [
        "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400",
        "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=400",
    ],
    "Smart Devices": [
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
        "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=400",
    ],
    "Beauty Products": [
        "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400",
        "https://images.unsplash.com/photo-1619451683892-7b4d8f47c1c8?w=400",
    ],
    "Grocery": [
        "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400",
        "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400",
    ],
    "Furniture": [
        "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400",
        "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=400",
    ],
}


def generate_product(category: str, idx: int) -> dict:
    cat_data = PRODUCTS_DB[category]
    template = random.choice(cat_data["templates"])
    brand = random.choice(cat_data["brands"])
    model = random.choice(template["models"])
    size = random.choice(template["sizes"])

    # Build name with variants
    name_template = template["name"]
    variants = template.get("variants", {})
    name_vars = {"brand": brand, "model": model, "size": size}
    for key, options in variants.items():
        name_vars[key] = random.choice(options)
    try:
        name = name_template.format(**name_vars)
    except KeyError:
        name = f"{brand} {model} {category} Product"
    name = name.strip().replace("  ", " ")

    min_p, max_p = template["price_range"]
    price = random.randint(min_p, max_p)
    price = round(price / 100) * 100  # Round to nearest 100

    original_price = price
    discount = random.choice([0, 0, 5, 10, 15, 20, 25, 30])
    if discount > 0:
        price = round(price * (1 - discount / 100) / 100) * 100

    rating = round(random.uniform(3.0, 5.0), 1)
    reviews = random.randint(10, 15000)
    popularity = round(random.uniform(20, 99), 1)
    inventory = random.randint(0, 500)

    specs = template["specs"].copy()
    for key, options in variants.items():
        if key in ["ram", "storage", "capacity", "gpu"]:
            specs[key.capitalize()] = str(name_vars.get(key, "")) + (
                "GB" if key in ["ram", "storage", "capacity"] else ""
            )

    description = (
        f"The {name} is a top-rated {category.lower()} product from {brand}. "
        f"Featuring {', '.join(list(specs.values())[:3])}, this product delivers "
        f"exceptional performance and value. Rated {rating}/5 by {reviews:,} verified buyers. "
        f"Perfect for everyday use with {'premium build quality and' if price > 10000 else ''} "
        f"reliable performance you can count on."
    )

    images = PRODUCT_IMAGE_URLS.get(category, ["https://via.placeholder.com/400"])

    return {
        "product_id": f"PROD-{category[:3].upper()}-{idx:05d}",
        "name": name,
        "brand": brand,
        "description": description,
        "category": category,
        "subcategory": model,
        "price": float(price),
        "original_price": float(original_price),
        "discount_percent": float(discount),
        "rating": rating,
        "reviews_count": reviews,
        "image_url": random.choice(images),
        "product_url": f"/products/PROD-{category[:3].upper()}-{idx:05d}",
        "tags": template["tags"] + [brand.lower(), category.lower()],
        "specifications": specs,
        "inventory_count": inventory,
        "popularity_score": popularity,
        "is_featured": popularity > 85,
        "is_trending": popularity > 78 and rating >= 4.0,
        "is_active": True,
    }


def generate_all_products(total: int = 5200) -> list:
    products = []
    categories = list(PRODUCTS_DB.keys())
    per_category = total // len(categories)
    extra = total - per_category * len(categories)

    idx = 1
    for i, category in enumerate(categories):
        count = per_category + (1 if i < extra else 0)
        for _ in range(count):
            products.append(generate_product(category, idx))
            idx += 1

    random.shuffle(products)
    return products


def generate_user_interactions(user_ids: list, product_ids: list, count: int = 20000) -> list:
    actions = ["view", "click", "add_to_cart", "purchase", "wishlist"]
    weights = [40, 25, 20, 10, 5]
    interactions = []

    from datetime import datetime, timedelta

    for _ in range(count):
        user_id = random.choice(user_ids)
        product_id = random.choice(product_ids)
        action = random.choices(actions, weights=weights)[0]
        days_ago = random.randint(0, 90)
        ts = (datetime.utcnow() - timedelta(days=days_ago, hours=random.randint(0, 23))).isoformat()

        interactions.append({
            "user_id": user_id,
            "product_id": product_id,
            "action": action,
            "timestamp": ts,
            "session_id": str(uuid.uuid4())[:8],
        })

    return interactions


if __name__ == "__main__":
    print("Generating 5200+ product dataset...")
    products = generate_all_products(5200)
    print(f"Generated {len(products)} products across {len(PRODUCTS_DB)} categories")

    out_file = OUTPUT_DIR / "products.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(products, f, indent=2, ensure_ascii=False)
    print(f"Saved products to {out_file}")

    # Category summary
    from collections import Counter
    cats = Counter(p["category"] for p in products)
    for cat, count in sorted(cats.items()):
        print(f"  {cat}: {count} products")

    print("\nDataset generation complete!")
