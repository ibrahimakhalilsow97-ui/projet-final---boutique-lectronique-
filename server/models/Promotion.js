import mongoose from "mongoose";

const promotionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
    value: { type: Number, required: true, min: 0 },
    code: { type: String, trim: true, uppercase: true, default: "" },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    description: { type: String, trim: true, default: "" }
  },
  { timestamps: true }
);

export default mongoose.model("Promotion", promotionSchema);
