"""Seeds comprehensive, realistic demo data for Plate2Plate."""
from datetime import datetime, timedelta, timezone
from database import SessionLocal
from models import Claim, FoodListing, NgoTransfer, Rating, StatusEvent, User
from security import hash_password


def seed_demo_data(password):
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)

        # 1. Users
        def get_or_create_user(email, name, role, org_name, address, lat, lng, is_verified=True):
            u = db.query(User).filter(User.email == email.lower()).first()
            if not u:
                u = User(
                    name=name,
                    email=email.lower(),
                    password_hash=hash_password(password),
                    role=role,
                    org_name=org_name,
                    phone="+91 98765 43210",
                    address=address,
                    latitude=lat,
                    longitude=lng,
                    is_verified=is_verified,
                )
                db.add(u)
                db.flush()
            else:
                u.password_hash = hash_password(password)
                u.is_verified = is_verified
                u.latitude = lat
                u.longitude = lng
                db.flush()
            return u

        donor = get_or_create_user(
            email="donor@demo.com",
            name="Chef Vikram Sengupta",
            role="donor",
            org_name="Grand Hyatt Banquet & Dining",
            address="32 Anna Salai, Guindy, Chennai",
            lat=13.0067,
            lng=80.2025,
            is_verified=True,
        )

        ngo1 = get_or_create_user(
            email="ngo@demo.com",
            name="Ananya Sharma",
            role="ngo",
            org_name="Feeding India Trust",
            address="14 Sardar Patel Road, Adyar, Chennai",
            lat=13.0012,
            lng=80.2565,
            is_verified=True,
        )

        ngo2 = get_or_create_user(
            email="hope@demo.com",
            name="Rahul Roy",
            role="ngo",
            org_name="Robin Hood Army Chennai",
            address="8 Besant Avenue, Besant Nagar, Chennai",
            lat=12.9984,
            lng=80.2690,
            is_verified=True,
        )

        admin = get_or_create_user(
            email="admin@demo.com",
            name="Priya Varma",
            role="admin",
            org_name="Plate2Plate Operations",
            address="Chennai Central, Chennai",
            lat=13.0827,
            lng=80.2707,
            is_verified=True,
        )

        pending_ngo = get_or_create_user(
            email="newngo@demo.com",
            name="Karthik Nair",
            role="ngo",
            org_name="Helping Hands Youth Foundation",
            address="45 2nd Avenue, Anna Nagar, Chennai",
            lat=13.0850,
            lng=80.2100,
            is_verified=False,
        )

        # 2. Food Listings
        existing_count = db.query(FoodListing).filter(FoodListing.donor_id == donor.id).count()
        if existing_count < 3:
            # Listing 1: Available - Wedding Buffet
            l1 = FoodListing(
                donor_id=donor.id,
                title="Wedding Banquet Surplus - Paneer Butter Masala & Biryani",
                food_type="Cooked Meals",
                description="High quality vegetarian feast prepared 2 hours ago. Stored in hot holding food-grade containers.",
                quantity_servings=85,
                address="Grand Hyatt Banquet Hall, Guindy, Chennai",
                latitude=13.0067,
                longitude=80.2025,
                prepared_at=now - timedelta(hours=2),
                safe_until=now + timedelta(hours=4),
                image_url="https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
                status="available",
            )
            db.add(l1)

            # Listing 2: Available - Bakery Breakfast Pastries
            l2 = FoodListing(
                donor_id=donor.id,
                title="Fresh Artisan Sourdough Breads & Croissants",
                food_type="Bakery & Baked Goods",
                description="Unsold morning batch from hotel bakery. Packed in clean dry bakery cartons.",
                quantity_servings=40,
                address="Grand Hyatt Bakery Lounge, Guindy, Chennai",
                latitude=13.0067,
                longitude=80.2025,
                prepared_at=now - timedelta(hours=4),
                safe_until=now + timedelta(hours=18),
                image_url="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
                status="available",
            )
            db.add(l2)

            # Listing 3: Available - Corporate Lunch Sandwiches
            l3 = FoodListing(
                donor_id=donor.id,
                title="Conference Lunch Boxes - Veg Wraps & Fruit Bowls",
                food_type="Packaged Meals",
                description="Surplus boxed executive lunches from medical conference.",
                quantity_servings=35,
                address="Grand Hyatt Conference Center, Guindy, Chennai",
                latitude=13.0067,
                longitude=80.2025,
                prepared_at=now - timedelta(hours=1),
                safe_until=now + timedelta(hours=5),
                image_url="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
                status="available",
            )
            db.add(l3)

            # Listing 4: Delivered - Past Successful Handover
            l4 = FoodListing(
                donor_id=donor.id,
                title="Sunday Brunch Buffet Surplus (Rice, Dal, Curries)",
                food_type="Cooked Meals",
                description="Delivered to community shelter.",
                quantity_servings=120,
                address="Grand Hyatt Main Kitchen, Guindy, Chennai",
                latitude=13.0067,
                longitude=80.2025,
                prepared_at=now - timedelta(days=2),
                safe_until=now - timedelta(days=2, hours=-6),
                image_url="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
                status="delivered",
            )
            db.add(l4)
            db.flush()

            # Claim for listing 4
            c4 = Claim(
                listing_id=l4.id,
                ngo_id=ngo1.id,
                status="completed",
                claimed_at=now - timedelta(days=2),
                picked_up_at=now - timedelta(days=2, hours=-1),
                delivered_at=now - timedelta(days=2, hours=-2),
            )
            db.add(c4)
            db.flush()

            # Rating for claim 4
            r1 = Rating(
                from_user_id=donor.id,
                to_user_id=ngo1.id,
                claim_id=c4.id,
                stars=5,
                feedback="Prompt arrival and very professional handling in insulated boxes. Fantastic team!",
            )
            r2 = Rating(
                from_user_id=ngo1.id,
                to_user_id=donor.id,
                claim_id=c4.id,
                stars=5,
                feedback="Food was hot, extremely well-packed, and fed over 100 people at our shelter.",
            )
            db.add_all([r1, r2])

        # 3. NGO Transfers
        t_count = db.query(NgoTransfer).count()
        if t_count == 0:
            # Transfer 1: Feeding India -> Robin Hood Army (completed)
            t1 = NgoTransfer(
                from_ngo_id=ngo1.id,
                to_ngo_id=ngo2.id,
                initiated_by_id=ngo1.id,
                item_description="Surplus Packaged Rice & Lentils (50kg bags)",
                quantity_servings=150,
                note="We received excess dry rations; routing to Besant Nagar community kitchen.",
                status="completed",
            )
            # Transfer 2: Robin Hood Army requesting from Feeding India (requested)
            t2 = NgoTransfer(
                from_ngo_id=ngo1.id,
                to_ngo_id=ngo2.id,
                initiated_by_id=ngo2.id,
                item_description="Request for 40 Packaged Dinner Servings for flood relief area",
                quantity_servings=40,
                note="High demand near coastal settlements tonight.",
                status="requested",
            )
            db.add_all([t1, t2])

        db.commit()
        print("Demo seed data successfully populated!")
    finally:
        db.close()


if __name__ == "__main__":
    import os
    seed_demo_data(os.environ["DEMO_PASSWORD"])
