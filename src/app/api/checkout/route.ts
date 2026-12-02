import { NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
apiVersion: "2024-06-20",
});

export async function POST(req: Request) {
try {
const { items } = await req.json();

const line_items = items.map((item: any) => ({
price_data: {
currency: "eur",
product_data: {
name: `${item.brand || item.marque || "Véhicule"} ${item.model || item.modele || ""}`,
},
unit_amount: Math.round((item.price || item.prix || 0) * 100),
},
quantity: item.quantity || 1,
}));

const session = await stripe.checkout.sessions.create({
payment_method_types: ["card"],
line_items,
mode: "payment",
success_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/commande/success`,
cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/panier`,
});

return NextResponse.json({ url: session.url });
} catch (err: any) {
return NextResponse.json({ error: err.message }, { status: 500 });
}
}
}
}