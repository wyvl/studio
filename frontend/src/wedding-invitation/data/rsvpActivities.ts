// The RSVP's optional after-wedding activities (the "activities" slide).
export const NOT_INTERESTED_ACTIVITY = "notInterested";

export const ACTIVITY_OPTIONS = [
  {
    label: "Hot Balloon (, approx. $495 per person with breakfast and transportation)",
    date: "07 Sept, Monday Early Morning",
    price: "$445.50 | was 495 | if 10+ ppl",
    description: "Enjoy a breathtaking hot air balloon ride over the picturesque landscapes of Cairns, followed by a delightful breakfast and convenient transportation back to your accommodation.",
    value: "hotBalloon",
    link: "https://www.hotair.com.au/"
  },
  {
    label: "National Park with River Drift (07 Sept, Monday Afternoon, approx. $145 per person)",
    date: "07 Sept, Monday Afternoon",
    price: "$155 | private group of 10",
    description: "Explore the stunning national park with a thrilling river drift experience, perfect for nature lovers and adventure seekers.",
    value: "nationalParkRiverDrift", 
    link: "https://backcountrybliss.com.au/tours/river-drift-snorkelling/"
  },
  {
    label: "Reef Magic Great Barrier Reef Tour Snorkel & Diving (08 Sept, Tuesday full day, $360 adult $185 child (4-14), free for infant (0-3). Snorkel and Lunch included. Optional extras such as Deep Diving. More details: https://www.reefmagic.com.au/)",
    date: "08 Sept, Tuesday full day",
    price: {
      adult: "$288 (was $360)",
      child: "$156 (was $195)",
      infant: "free (0-3)"
    },
    description: "Experience the beauty of the Great Barrier Reef with a thrilling snorkeling and diving adventure, complete with snorkel and lunch included.",
    value: "reefMagicTour", 
    link: "https://www.reefmagic.com.au/"
  },
  {
    label: "I am not interested.",
    value: NOT_INTERESTED_ACTIVITY
  }
] as const;
