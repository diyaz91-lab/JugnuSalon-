/* Seed content for the Jugnu Salon CMS.
   Mirrors the current static site exactly so publishing changes never
   alters the design until the owner edits something. */

function buildSeed() {
  const menu = [
    ['bridal', 'Bridal Makeup', 'Senior artist, signature and Nazish Bangash signature bridal looks — timeless to modern glam.', 'From Rs. 25,000', 'senior artist', 'Bridal Makeup'],
    ['bridal', 'Walima Makeup', 'A reception look composed to complement your walima outfit, hair and jewellery.', 'From Rs. 25,000', 'senior artist', 'Walima Makeup'],
    ['bridal', 'Bridal Hair Styling', 'Hair setting, styling, dupatta and jewellery setting to finish your bridal look.', 'From Rs. 2,000', 'hair & styling', 'Hair Styling'],
    ['party', 'Party Makeup', 'Soft glam to full glam in four artist tiers — signature, senior, artist and junior.', 'From Rs. 5,500', 'junior artist', 'Party Makeup'],
    ['mehndi', 'Mehndi, Nikkah & Engagement', 'Event makeup for mehndi, nikkah and engagement celebrations.', 'From Rs. 15,000', 'senior artist', 'Mehndi & Nikkah Makeup'],
    ['hair', 'Precision Haircut', 'Artist cuts from Rs. 3,000, plus the signature cut by Nazish Bangash (Rs. 5,500–8,000).', 'From Rs. 3,000', 'with blowdry', 'Haircut'],
    ['hair', 'Hair Styling', 'Blow-dries, straightening, curls, beach waves and extensions with a polished finish.', 'From Rs. 1,500', 'blowdry', 'Hair Styling'],
    ['hair', 'Colour & Highlights', 'L’Oréal grey coverage, full-head colour, toning, gloss and highlights.', 'From Rs. 4,500', 'grey coverage', 'Color & Highlights'],
    ['hair', 'Balayage & Colour Correction', 'Hand-painted balayage, French balayage and corrective colour by senior artists.', 'From Rs. 25,000', 'L’Oréal', 'Balayage & Colour'],
    ['hair', 'Keratin, Rebonding & Smoothing', 'L’Oréal Xtenso, GK and coffee keratin, rebonding and nanoplastia.', 'From Rs. 16,000', 'keratin', 'Keratin & Smoothing'],
    ['hair', 'Hair Treatments', 'L’Oréal and Olaplex treatments plus protein repair for softer, stronger hair.', 'From Rs. 2,500', 'protein treatment', 'Hair Treatments'],
    ['skin', 'Facial', 'Simple, whitening, herbal, gold, acne, Janssen and Thalgo facials.', 'From Rs. 2,800', 'simple facial', 'Facial'],
    ['skin', 'HydraFacial', 'Manual HydraFacial treatment to cleanse, exfoliate and refresh the skin.', 'Rs. 7,500', 'manual hydra facial', 'HydraFacial'],
    ['skin', 'Skin Care', 'Face cleansing, polishing and clean-up services for your skin’s needs.', 'From Rs. 1,000', 'face cleansing', 'Facial'],
    ['skin', 'Waxing & Threading', 'Eyebrows, lips, face and full-body waxing and threading with fruit wax.', 'From Rs. 150', 'upper lips threading', 'Waxing & Threading'],
    ['nails', 'Manicure & Pedicure', 'Signature, Co Natural, whitening and detox manicures and pedicures, plus paraffin care.', 'From Rs. 1,500', 'simple manicure', 'Manicure & Pedicure'],
    ['nails', 'Nail Artistry', 'Nail paint, French tips and gel colour application for hands and feet.', 'From Rs. 500', 'nail paint', 'Nail Art'],
    ['body', 'Massage & Body Care', 'Head, shoulder, back, leg and full-body massages, including hot stone.', 'From Rs. 1,500', 'head massage', 'Massage & Body Care'],
    ['body', 'Polishing, Scrub & Spa', 'Full-body polishing, body scrub and a three-hour spa ritual.', 'From Rs. 10,000', 'full body', 'Body Spa & Polishing'],
  ].map((r, i) => ({ id: 'm' + (i + 1), cat: r[0], name: r[1], desc: r[2], price: r[3], note: r[4], book: r[5] }));

  const svcCards = [
    ['hair', 'Haircuts', 'Tailored Cut', 'Professional cuts tailored to your style and needs.', 'From Rs. 3,000', 'Haircut', 'Hi Jugnu Salon, I would like to inquire about a haircut.', false],
    ['hair', 'Hair Styling', 'Blowdry & Style', 'Styling for everyday looks and special days.', 'From Rs. 1,500', 'Hair Styling', 'Hi Jugnu Salon, I would like to inquire about hair styling.', false],
    ['hair', 'Hair Treatments', 'Nourishing', 'Customized hair care and rejuvenating treatments.', 'From Rs. 2,500', 'Hair Treatments', 'Hi Jugnu Salon, I would like to inquire about hair treatments.', false],
    ['hair', 'Color & Highlights', 'Babylights', 'Colour and highlights to refresh your look.', 'From Rs. 4,500', 'Color & Highlights', 'Hi Jugnu Salon, I would like to inquire about colour and highlights.', false],
    ['bridal', 'Bridal Makeup', 'Couture Bridal', 'Personalized makeup styling tailored for your wedding day.', 'From Rs. 25,000', 'Bridal Makeup', 'Hi Jugnu Salon, I would like to inquire about bridal makeup.', false],
    ['bridal', 'Bridal Services', 'Full Suite', 'Message the team on WhatsApp to discuss your date and desired bridal look.', 'By consultation', 'Bridal Package', 'Hi Jugnu Salon, I would like to discuss full bridal services.', false],
    ['occasion', 'Party Makeup', 'Party Glam', 'Makeup for parties and special events.', 'From Rs. 5,500', 'Party Makeup', 'Hi Jugnu Salon, I would like to inquire about party makeup.', false],
    ['occasion', 'Mehndi', 'Henna Art', 'Mehndi for weddings and celebrations.', 'From Rs. 15,000', 'Mehndi & Nikkah Makeup', 'Hi Jugnu Salon, I would like to inquire about mehndi.', false],
    ['occasion', 'Special-Event Styling', 'Complete Look', 'Styling to help you look your best on your special day.', 'By consultation', 'Other', 'Hi Jugnu Salon, I would like to inquire about special-event styling.', true],
    ['skin', 'Facial', 'Rejuvenating', 'Rejuvenating facial for refreshed, radiant skin.', 'From Rs. 2,800', 'Facial', 'Hi Jugnu Salon, I would like to inquire about a facial.', false],
    ['skin', 'Skincare', 'Custom Glow', 'Skincare services tailored specifically to your skin type.', 'From Rs. 1,000', 'Facial', 'Hi Jugnu Salon, I would like to inquire about skincare.', false],
  ].map((r, i) => ({ id: 's' + (i + 1), cat: r[0], name: r[1], tag: r[2], desc: r[3], price: r[4], book: r[5], wa: r[6], wide: r[7] }));

  const pkgs = [
    ['01 / Hair', 'Hair Care & Styling', 'A personalized combination of haircuts, styling, treatments or colour services to refresh your look.', false, 'Request Quote', 'Hi Jugnu Salon, I would like pricing for the Hair Care & Styling package.'],
    ['02 / Bridal', 'Bridal Beauty', 'Bridal makeup and tailored beauty planning for your wedding day. Discuss your date and desired look with our team.', true, 'Request Bridal Quote', 'Hi Jugnu Salon, I would like pricing for the Bridal Beauty package.'],
    ['03 / Occasion', 'Occasion Glam', 'Party makeup, mehndi and special-event styling for celebrations and memorable moments.', false, 'Request Quote', 'Hi Jugnu Salon, I would like pricing for the Occasion Glam package.'],
    ['04 / Skin', 'Facial & Skin Care', 'Choose facial and skincare services suited to your skin needs after a personalized consultation.', false, 'Request Quote', 'Hi Jugnu Salon, I would like pricing for the Facial & Skin Care package.'],
  ].map((r, i) => ({ id: 'p' + (i + 1), no: r[0], title: r[1], desc: r[2], featured: r[3], flag: 'Bridal Special', price: 'Price on request', cta: r[4], wa: r[5] }));

  const bridalPkgs = [
    {
      id: 'bp1', tag: 'Signature artist', title: 'Platinum Package', price: 'Rs. 80,000',
      items: 'Mehndi, Barat & Walima makeup\nFacial\nManicure & pedicure\nEyebrows & upper lips',
      wa: "Assalam-o-Alaikum Jugnu Salon Kohat, I'd like to enquire about the Platinum bridal package.",
    },
    {
      id: 'bp2', tag: 'Senior artist', title: 'Gold Package', price: 'Rs. 65,000',
      items: 'Mehndi, Barat & Walima makeup\nFacial\nManicure & pedicure\nEyebrows & upper lips',
      wa: "Assalam-o-Alaikum Jugnu Salon Kohat, I'd like to enquire about the Gold bridal package.",
    },
    {
      id: 'bp3', tag: 'Party', title: 'Party Makeup', price: 'From Rs. 5,500',
      items: 'Signature — Rs. 10,000\nSenior artist — Rs. 8,500\nArtist — Rs. 6,500\nJunior artist — Rs. 5,500',
      wa: "Assalam-o-Alaikum Jugnu Salon Kohat, I'd like to enquire about party makeup.",
    },
  ];

  const reviews = [
    ['Google Client', 'Verified client', 'The staff was really patient and cooperative with great skills. It was a great experience.'],
    ['mahrosh gul', '3 months ago', 'Really good experience once again at Jugnu Salon Kohat. Wajeeha did a relaxing facial. Shaheena did babylights with so much effort and care, plus a cut which I really liked and which transformed my look. I always look forward to Jugnu Salon for whatever service I want and the staff never disappoints. Nazish Bangash did my haircut last time; she is so considerate and knows how to satisfy her client. Thumbs up for the Jugnu team!'],
    ['Hera bangash', '3 months ago', 'Got my haircut done by Maryam. Such a nice person; she listened to me carefully and did it exactly the way I wanted. First-time best ever experience in Kohat ❤️❤️'],
    ['Humee khan', 'Verified client', 'I had a very good experience with the facial at Jugno. I highly recommend it because of their excellent service and great results.'],
    ['Naeema Aziz', '3 months ago', 'Had an amazing haircut today! The staff was friendly and really listened to what I wanted. My hair looks and feels so good.'],
    ['Omal Baneen', '3 months ago', 'Assalam o alaikum! It is my second experience. Masha Allah, first of all the workers are very supportive and ask before doing everything. The prices are reasonable. I got my haircut here for the first time and it turned out very nice. Thank you so much. Keep it up, all of you! 💗🌟'],
    ['Momna Rajpoot', 'Verified client', 'I have done all my wedding makeup from Jugnu Salon Kohat, especially for my big day. I trust them, and after monthly treatments and facials in Kohat, I only choose them.'],
    ['Hoorainshinwari Khan', '3 months ago', 'Great service, welcoming staff, and a spotless atmosphere. I had a wonderful experience and was very pleased with my visit. Highly recommended!'],
    ['javeria khattak', '3 months ago', 'Highly recommended. Special thanks to Ma’am Nazish, a very humble person. Her way of dealing with clients is very caring and loving. Highly obliged! ❤️❤️'],
    ['Anam Khan', '3 months ago', 'I had a wonderful experience at Jugno Salon today. I got my haircut there and I am really happy with the results. A special thanks to Nazish Bangash for her amazing work, professionalism and attention to detail. She understood exactly what I wanted and gave me a haircut that looks even better than I expected. The service was excellent, the atmosphere was great and the staff was very welcoming. I truly appreciate the effort and dedication. Highly recommended! Thank you so much Jugnu Salon and especially Nazish Bangash for the amazing service! ❤️✂️'],
  ].map((r, i) => ({ id: 'r' + (i + 1), name: r[0], meta: r[1], stars: 5, source: 'Google', text: r[2] }));

  const transform = [
    ['t1.jpg', 735, 919, 'bridal', 'Bridal', 'Signature Bride', 'Bridal close-up with emerald jewellery and soft pink makeup'],
    ['t2.jpg', 736, 920, 'bridal', 'Bridal', 'Marigold Glow', 'Golden bridal makeup with warm orange dupatta'],
    ['t3.jpg', 736, 736, 'eyes', 'Eye Artistry', 'Gold Leaf Eye', 'Close-up of a gold glitter eye with winged liner'],
    ['t4.jpg', 736, 920, 'bridal', 'Bridal', 'Rosewood Glam', 'Maroon bridal glam with green and ruby jewellery'],
    ['t5.jpg', 736, 1104, 'bridal', 'Bridal', 'Chocolate Waves', 'Chocolate brown curls with bronze bridal makeup'],
    ['t6.jpg', 736, 1104, 'eyes', 'Eye Artistry', 'Rose Gold Eye', 'Close-up of a rose gold shimmer eye with sharp liner'],
    ['t7.jpg', 736, 1104, 'bridal', 'Bridal', 'Ruby Bride', 'Ruby red bridal jewellery with golden shimmer makeup'],
    ['t8.jpg', 720, 971, 'soft', 'Soft Glam', 'Blush Hour', 'Soft blush makeup with silver glitter eyes'],
    ['t9.jpg', 474, 474, 'soft', 'Soft Glam', 'Barely-There Glow', 'Natural nude glam with soft brown eyeshadow'],
  ];

  const lookbook = transform.map((r, i) => ({
    id: 'l' + (i + 1), src: '/images/gallery/transform/' + r[0], alt: r[6], w: r[1], h: r[2],
    cat: r[0] === 't3.jpg' || r[0] === 't6.jpg' ? 'Eyes' : r[4], caption: r[5],
  }));

  const transformations = transform.map((r, i) => ({
    id: 't' + (i + 1), src: '/images/gallery/transform/' + r[0], alt: r[6], w: r[1], h: r[2],
    catKey: r[3], cat: r[4], caption: r[5],
  }));

  const pricelist = Array.from({ length: 12 }, (_, i) => ({
    id: 'pl' + (i + 1),
    src: '/images/services/pricelist/p' + (i + 1) + '.jpg',
    alt: i === 0 ? 'Waxing and threading price list' : 'Jugnu Salon price list page ' + (i + 1),
  }));

  const socialPreviews = [
    { id: 'sp1', src: '/images/gallery/social/preview-gold.jpg', w: 736, h: 981, alt: 'Golden bridal glam close-up with red lips', capTitle: 'Bridal looks', capSub: '@jugnusalonkohat' },
    { id: 'sp2', src: '/images/gallery/social/preview-pearl.jpg', w: 736, h: 1104, alt: 'Soft bridal makeup with pearl jewellery', capTitle: 'Bridal makeup', capSub: '@jugnusalonkohat' },
    { id: 'sp3', src: '/images/gallery/social/preview-glam.jpg', w: 720, h: 1280, alt: 'Pink glam bridal look with eye close-ups', capTitle: 'Glam close-ups', capSub: '@jugnusalonkohat' },
  ];

  const tiktokReels = [
    ['bridal', 'Bridal Glam', 'Signature Bride — Nazish Bangash', '7620891175267929362'],
    ['bridal', 'Bridal Glam', 'Bridal Makeover', '7643721459096964370'],
    ['salon', 'Salon Care', 'Kohat Salon Vibe', '7706043108181708050'],
    ['hair', 'Hair Makeover', 'Client Hair Styling', '7695747935518182664'],
    ['bridal', 'Bridal Look', 'Bridal Elegance', '7690263853707414802'],
    ['salon', 'Salon Atmosphere', 'Client Experience', '7694571059449842952'],
    ['hair', 'Hair Cut & Care', 'Babylights & Cut', '7664326006601174279'],
  ].map((r, i) => ({ id: 'v' + (i + 1), cat: r[0], tag: r[1], caption: r[2], vid: r[3] }));

  const bookingOptions = [
    'Bridal Makeup', 'Walima Makeup', 'Party Makeup', 'Mehndi & Nikkah Makeup',
    'Hair Styling', 'Haircut', 'Color & Highlights', 'Balayage & Colour',
    'Keratin & Smoothing', 'Hair Treatments', 'Facial', 'HydraFacial',
    'Waxing & Threading', 'Manicure & Pedicure', 'Nail Art', 'Massage & Body Care',
    'Body Spa & Polishing', 'Bridal Package', 'Other',
  ];

  const text = {
    'home.hero.eyebrow': 'Premium Beauty Studio · Kohat',
    'home.hero.eyebrowB': 'Glow with Grace',
    'home.hero.b1.title': 'Before the\nbeauty begins.',
    'home.hero.b1.lead': 'Bridal makeup and hair styling in Kohat, composed with care.',
    'home.hero.b2.title': 'Every detail\ntells a story.',
    'home.hero.b2.lead': 'Skin, colour and gold, placed one detail at a time.',
    'home.hero.b3.title': 'Elegance in every\ntransformation.',
    'home.hero.b4.title': 'Jugnu Salon',
    'home.hero.b4.lead': 'Discover the art of beauty.',
    'home.hero.cta1': 'Book Your Appointment',
    'home.hero.cta2': 'Explore Services',

    'home.story.label': 'Our Story',
    'home.story.title': 'Beauty Meets *Artistry*',
    'home.story.p1': 'Founded in 2018 with a passion for beauty, creativity, and self-confidence, Jugnu Salon Kohat is dedicated to helping every client look and feel their best. Our vision is to create a welcoming salon experience where professional beauty services, personalized care, and artistry come together.',
    'home.story.p2': 'From the moment you step into Jugnu Salon, you’ll enter a comfortable and elegant environment designed to help you relax, refresh, and feel confident. We take the time to understand your style, preferences, and occasion so we can create a look that truly reflects you.',
    'home.story.p3': 'Whether you’re preparing for your wedding, a special occasion, or simply looking to refresh your everyday look, our team is committed to delivering professional services with attention to detail and care.',
    'home.story.frameTag': 'Jugnu Salon · Since 2018',

    'home.services.label': 'Our Services',
    'home.services.title': 'Exceptional *Beauty* Care',
    'home.services.lead': 'From precision cuts to radiant skin, discover our complete range of premium beauty services — designed to bring out your best.',
    'home.card1.title': 'Hair Styling & Care',
    'home.card1.desc': 'Refresh your look with professional haircuts, styling, treatments, and customized hair care tailored to your style and needs.',
    'home.card2.title': 'Bridal Makeup',
    'home.card2.desc': 'Create your perfect bridal look with personalized makeup styling designed for your special day, from elegant and timeless to glamorous and modern.',
    'home.card3.title': 'Occasion Services',
    'home.card3.desc': 'From party makeup and mehndi to special-event styling, our team helps you look your best for every memorable occasion.',
    'home.card4.title': 'Facial & Skin Care',
    'home.card4.desc': 'Pamper your skin with rejuvenating facial and skincare services designed to leave you feeling refreshed, radiant, and confident.',

    'home.menu.label': 'The Menu',
    'home.menu.title': 'Services & *Rituals*',
    'home.menu.lead': 'Browse the full salon menu, then choose a treatment and book. Prices shown are starting points from our published salon price list — final pricing is confirmed at consultation.',

    'home.bridal.label': 'The Bridal Experience',
    'home.bridal.title': 'The Bridal *Experience*',
    'home.bridal.p1': 'Create your perfect bridal look with personalized makeup styling designed for your special day — from elegant and timeless to glamorous and modern. Hair, makeup and finishing are composed together, so every detail belongs to you.',
    'home.bridal.p2': 'From party makeup and mehndi to special-event styling, our team helps you look your best for every memorable occasion.',
    'home.bridal.frameTag': 'Bridal by Jugnu',
    'home.bridal.note': 'Packages and prices as published in our salon price list — final details are confirmed at your consultation.',

    'home.gallery.label': 'Lookbook',
    'home.gallery.title': 'Transformations',
    'home.gallery.lead': 'A close-up lookbook of bridal, eye artistry and soft glam looks to inspire your next visit.',
    'home.gallery.hint': 'Tap any look to enlarge',

    'home.ba.label': 'Transformations',
    'home.ba.title': 'Before & *After*',
    'home.ba.lead': 'The difference is in the details — skin prepared, features defined and hair finished to sit perfectly with the look. Drag the slider to reveal the transformation.',

    'home.pricing.label': 'Pricing',
    'home.pricing.title': 'Service *Packages*',
    'home.pricing.lead': 'Transparent pricing for our premium services. Each package includes a personalized consultation.',
    'home.pricing.note': 'Prices as published by **Jugnu Salon Kohat** — tap any price list to view it larger. Final quotes are confirmed at consultation.',

    'home.social.label': 'TikTok & Social',
    'home.social.title': 'Follow the *glow*',
    'home.social.lead': 'Bridal reels, hair transformations and behind-the-scenes moments — follow along and find your next look.',
    'home.social.note': 'Category previews — every card opens the salon’s real TikTok profile. New reels can be embedded as they are published.',

    'home.reviews.label': 'Testimonials',
    'home.reviews.title': 'What Our Clients *Say*',
    'home.reviews.lead': 'The kindest words come from our clients. We don’t publish reviews we can’t verify — read real feedback on Google, or share your own experience.',
    'home.reviews.card1.title': 'Read genuine reviews',
    'home.reviews.card1.desc': 'We don’t publish reviews we can’t verify. Read real client feedback on the salon’s Google Business profile.',
    'home.reviews.card2.title': 'Share your experience',
    'home.reviews.card2.desc': 'Visited Jugnu Salon? Your kind words help other brides find us — send your feedback directly to the salon.',
    'home.reviews.card3.title': 'Tag your glow',
    'home.reviews.card3.desc': 'Post your transformation and tag **@jugnusalonkohat** — we love seeing how your look came together.',

    'home.book.label': 'Appointments',
    'home.book.title': 'Book Your *Appointment*',
    'home.book.lead': 'Tell us what you’re dreaming of. Your request opens WhatsApp so we can confirm the details personally.',
    'home.book.sideTitle': 'Visit the salon',

    'home.contact.label': 'Find Us',
    'home.contact.title': 'Find Us in *Kohat*',
    'home.contact.lead': 'Ready to refresh your look or prepare for your special day? Contact Jugnu Salon Kohat to schedule your appointment or consultation.',

    'footer.brand': 'Where beauty meets artistry. Experience the transformation at Jugnu Salon Kohat — bridal, hair and skincare made personal.',
    'footer.copyright': '© 2026 Jugnu Salon Kohat. All rights reserved.',
    'footer.tagline': 'Glow with grace · Kohat',

    'svc.hero.label': 'The Atelier',
    'svc.hero.title': 'Our Bespoke *Services*',
    'svc.hero.lead': 'Every service at Jugnu Salon Kohat begins with a personalized consultation, so your look suits your style, grace and special occasion.',
    'svc.cat.hair.title': 'Hair Styling *& Care*',
    'svc.cat.hair.desc': 'Refresh your look with professional haircuts, styling, treatments and customized hair care tailored to your style and needs.',
    'svc.cat.hair.cta': 'Book Hair Service',
    'svc.cat.hair.ctaService': 'Hair Styling',
    'svc.cat.bridal.title': 'Bridal *Makeup*',
    'svc.cat.bridal.desc': 'Create your perfect bridal look with personalized makeup styling designed for your special day, from elegant and timeless to glamorous and modern.',
    'svc.cat.bridal.cta': 'Book Bridal Makeup',
    'svc.cat.bridal.ctaService': 'Bridal Makeup',
    'svc.cat.occasion.title': 'Occasion *Services*',
    'svc.cat.occasion.desc': 'From party makeup and mehndi to special-event styling, our team helps you look your best for every memorable occasion.',
    'svc.cat.occasion.cta': 'Book Occasion Service',
    'svc.cat.occasion.ctaService': 'Party Makeup',
    'svc.cat.skin.title': 'Facial *& Skin Care*',
    'svc.cat.skin.desc': 'Pamper your skin with rejuvenating facial and skincare services designed to leave you feeling refreshed, radiant and confident.',
    'svc.cat.skin.cta': 'Book Facial Care',
    'svc.cat.skin.ctaService': 'Facial',
    'svc.note': 'Starting prices are taken from Jugnu Salon Kohat’s published price list — final quotes are confirmed at consultation.',
    'svc.packages.label': 'Pricing & Packages',
    'svc.packages.title': 'Service *Packages*',
    'svc.packages.lead': 'Transparent guidance for our premium salon services. Every package begins with a personalized consultation, so we can recommend the right services for your style, occasion and needs.',
    'svc.packages.note': 'Final pricing depends on the selected services and your requirements. Contact the salon for the latest package details and a personalized quote.',
    'svc.reviews.label': 'Google Reviews',
    'svc.reviews.title': 'What Our Clients *Say*',
    'svc.reviews.lead': 'Real feedback shared by named clients on Google. Wording is shown as posted — read the reviews in full on the salon’s Google profile.',
    'svc.reviews.source': 'Google Business reviews for Jugnu Salon Kohat',
    'svc.cta.label': 'Ready for your glow up?',
    'svc.cta.title': 'Love What You *See?*',
    'svc.cta.lead': 'Share your favourite look with the team on WhatsApp, or send an appointment request with your preferred date and service.',

    'tf.hero.badge': 'Bridal & Glam Portfolio',
    'tf.hero.title': 'The Transformation *Gallery*',
    'tf.hero.lead': 'Bridal glow-ups, eye artistry and soft glam close-ups — a closer look at the finishes created at Jugnu Salon Kohat.',
    'tf.note': 'Tap any look to view it larger. Every transformation is tailored at consultation — bring a reference photo and we will adapt it to your features, outfit and occasion.',
    'tf.cta.label': 'Your turn',
    'tf.cta.title': 'Find Your *Signature* Look',
    'tf.cta.lead': 'Share the look you love on WhatsApp, or send an appointment request with your preferred date, occasion and service.',

    'tt.hero.badge': '@jugnusalonkohat Official Feed',
    'tt.hero.title': 'TikTok Reels & *Transformations*',
    'tt.hero.lead': 'Explore real client makeovers, hair highlights, bridal glam and behind-the-scenes moments straight from Jugnu Salon Kohat.',
    'tt.note': 'Videos load directly from TikTok. If an embed is blocked on your network, use “Open on TikTok” to watch the reel in the app.',
    'tt.closeup.label': 'Off the screen',
    'tt.closeup.title': 'Bridal *Close-Ups*',
    'tt.closeup.lead': 'A closer look at the bridal, eye and soft glam finishes behind our reels.',
    'tt.cta.label': 'Ready for your glow up?',
    'tt.cta.title': 'Love What You *See?*',
    'tt.cta.lead': 'Share your favourite TikTok reel with us on WhatsApp, or send an appointment request with your preferred date and service.',
  };

  return {
    text: text,
    'img:home.story': { src: '/images/gallery/about.jpg', alt: 'Warm champagne-lit interior of Jugnu Salon Kohat' },
    'img:home.baBefore': { src: '/images/gallery/ba-before.jpg', alt: 'Natural look before bridal makeup' },
    'img:home.baAfter': { src: '/images/gallery/ba-after.jpg', alt: 'Bridal makeup and styling at Jugnu Salon Kohat' },
    'video:home.bridal': { src: '/videos/hero/bridal-experience.mp4', poster: '/images/hero/bridal-video-poster.jpg' },
    'list:menu': menu,
    'list:svcCards': svcCards,
    'list:pkgs': pkgs,
    'list:bridalPkgs': bridalPkgs,
    'list:reviews': reviews,
    'list:lookbook': lookbook,
    'list:transformations': transformations,
    'list:pricelist': pricelist,
    'list:socialPreviews': socialPreviews,
    'list:tiktokReels': tiktokReels,
    'settings:contact': {
      address1: 'Commercial Market, Sector 9 KDA',
      address2: 'Kohat, Pakistan 26280',
      phoneDisplay: '+92 333 1902 062',
      phoneIntl: '923331902062',
      email: '',
      mapQuery: 'Commercial Market Sector 9 KDA, Kohat, Pakistan',
    },
    'settings:social': {
      instagram: 'https://www.instagram.com/jugnusalonkohat',
      instagramHandle: '@jugnusalonkohat',
      facebook: 'https://www.facebook.com/JugnuSalonKohat',
      facebookHandle: 'JugnuSalonKohat',
      tiktok: 'https://www.tiktok.com/@jugnusalonkohat',
      tiktokHandle: '@jugnusalonkohat',
    },
    'settings:hours': {
      '1': 'Closed', '2': '9am – 7pm', '3': '9am – 7pm', '4': '9am – 7pm',
      '5': '9am – 7pm', '6': '9am – 5pm', '0': 'Closed',
    },
    'settings:booking': { options: bookingOptions, formNote: 'This opens WhatsApp — your booking is confirmed once we reply.' },
  };
}

module.exports = { buildSeed };
