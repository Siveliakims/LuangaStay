export type Role = "tourist" | "property_owner" | "safari_guide" | "administrator";
export type ListingKind = "accommodation" | "guide" | "experience";

export type Stay = {
  id: string;
  name: string;
  location: string;
  description: string;
  price_zmw: number;
  price_usd: number;
  cover_image_url: string;
  property_type: string;
  rating: number;
  review_count: number;
  amenities: string[];
  host_name: string;
  owner_user_id?: string;
  gallery_image_urls?: string[];
  max_guests?: number;
  latitude?: number;
  longitude?: number;
};

export type Guide = {
  id: string;
  name: string;
  location: string;
  description: string;
  price_zmw: number;
  price_usd: number;
  image_url: string;
  languages: string[];
  certifications: string[];
  rating: number;
  review_count: number;
  package_price_zmw?: number | null;
  package_price_usd?: number | null;
  package_days?: number | null;
};

export type Experience = {
  id: string;
  name: string;
  location: string;
  description: string;
  price_zmw: number;
  price_usd: number;
  image_url: string;
  category: string;
  duration_hours: number;
  rating: number;
};
