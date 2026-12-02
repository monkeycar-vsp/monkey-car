import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
apiVersion: "2024-06-20",
});

const supabase = createClient(
process.env.NEXT_PUBLIC_SUPABASE_URL || "",
process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export async function POST(req: Request) {
try {
const body = await req.json();
const { items, customer } = body;

if (!items || items.length === 0) {
return NextResponse.json({ error: "Panier vide" }, { status: 400 });
}

const total = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);

const { data: order, error: orderError } = await supabase
.from("orders")
.insert({
total,
status: "pending",
customer_email: customer?.email || "",
customer_name: customer?.name || "",
items: items,
})
.select()
.single();

if (orderError) throw orderError;

const session = await stripe.checkout.sessions.create({
payment_method_types: ["card"],
mode: "payment",
success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/success?order=${order.id}`,
cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/panier`,
line_items: items.map((item: any) => ({
price_data: {
currency: "eur",
product_data: {
name: item.name,
},
unit_amount: Math.round(item.price * 100),
},
quantity: item.quantity,
})),
metadata: {
order_id: order.id,
},
});

return NextResponse.json({ url: session.url });
} catch (err: any) {
console.error(err);
return NextResponse.json({ error: err.message }, { status: 500 });
}
}