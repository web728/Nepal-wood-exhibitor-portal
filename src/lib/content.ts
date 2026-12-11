/**
 * Information Centre content — operational rules preserved from the 11th
 * Exhibitor Manual, Forms A/B/C and the Venue Branding document. Schedule,
 * contacts and hotels are rendered from editable Settings; the rule text below
 * preserves exact meaningful source wording (not vague summaries).
 */
export interface InfoSection {
  id: string;
  title: string;
  category: 'Schedule' | 'Setup & Build' | 'Technical' | 'Safety' | 'Commercial' | 'Logistics' | 'Branding';
  points: string[];
}

export const INFO_SECTIONS: InfoSection[] = [
  {
    id: 'possession',
    title: 'Stall possession & setup schedule',
    category: 'Schedule',
    points: [
      'Bare Scheme space is ready for stall construction from 25 Jan 2027, 08:00 PM onwards. Companies displaying machines must place machinery in their stalls within this window.',
      'Shell Scheme stall setup and possession begins 27 Jan 2027, 10:00 AM onwards.',
      'Distribution of chairs, counters, waste bins and pre-ordered extra requirements: 27 Jan 2027, 05:00 PM onwards.',
      'Power for testing of equipment & machinery is supplied 27 Jan 2027, 06:00 PM – 09:00 PM.',
      'All stalls must be fully set up and all interior work completed by 27 Jan 2027, 11:55 PM.',
    ],
  },
  {
    id: 'show-timings',
    title: 'Exhibition timings',
    category: 'Schedule',
    points: [
      'The exhibition is open 28–31 January 2027, 11:00 AM to 6:00 PM each day.',
      'For assistance during setup, contact the on-site support desk near the main entrance.',
    ],
  },
  {
    id: 'move-out',
    title: 'Dismantling & move-out',
    category: 'Schedule',
    points: [
      'Removal and packing of samples and display materials: 31 Jan 2027, 06:00 PM onwards.',
      'Stall dismantling: 31 Jan 2027, 06:30 PM – 11:30 PM.',
      'Dismantling and removal of goods must be completed by 11:30 PM on the last day. Coordinate with Swift International for safe, timely removal.',
      'Secure all valuable items during dismantling. Follow on-site staff instructions at the designated loading areas for a smooth exit.',
    ],
  },
  {
    id: 'height',
    title: 'Height & structural guidelines',
    category: 'Setup & Build',
    points: [
      'The portal enforces a maximum stall height of 3 metres by default (Exhibitor Manual). Note: Form C states structures may go up to 4 metres — this conflict is flagged and the limit is configurable by the organizer.',
      'Hanging structures are not allowed (Form C).',
      'All stall structures must be stable and secure, built using durable materials that do not pose a safety risk.',
      'Only signage/branding within the allocated stall space is allowed; it must not obstruct neighbouring stalls or walkways. Hanging or overhead signage requires prior organizer approval.',
    ],
  },
  {
    id: 'inclusions',
    title: 'Shell scheme inclusions',
    category: 'Setup & Build',
    points: [
      'Shell stalls include spotlights (100W), 15A sockets, reception tables, chairs and a waste basket, scaled by stall area. See your stall card for the exact quantities for your area.',
      'Additional furniture, lighting and electrical items can be ordered via the Extra Requirements form (Form A).',
    ],
  },
  {
    id: 'electrical',
    title: 'Electrical installations',
    category: 'Technical',
    points: [
      'Electrical work (additional lighting or machinery) must be carried out by certified personnel.',
      'Exhibitors are responsible for ensuring all electrical equipment meets safety standards. Unauthorized connections or overloading power points are strictly prohibited.',
      'A lighting connection must be ordered for each lighting apparatus. One light bulb / one tube = one lighting connection (Form B).',
      'Power is charged per KW: build-up days and show days are billed separately. Generators are available as all-inclusive packages (cable, panel, transport, technician, fittings, fuel).',
    ],
  },
  {
    id: 'custom-elements',
    title: 'Custom elements & noise',
    category: 'Technical',
    points: [
      'Custom installations/displays (e.g. LED screens, audio equipment) must be pre-approved by the organizers.',
      'These must not cause excessive noise or inconvenience. Indoor sound should remain below 85 dB.',
    ],
  },
  {
    id: 'fire-safety',
    title: 'Fire safety & emergencies',
    category: 'Safety',
    points: [
      'All materials used in stall construction should be non-flammable.',
      'Keep fire exits and pathways clear at all times. Emergency exits are clearly marked throughout the venue.',
      'A first-aid station is available on-site for minor medical needs. For emergencies contact on-site security or the emergency desk: +91 9810855697, +977 9801171141.',
      'In an emergency, follow directions from expo staff and security personnel.',
    ],
  },
  {
    id: 'insurance',
    title: 'Insurance',
    category: 'Safety',
    points: [
      'Exhibitors are encouraged to insure their products, displays and equipment against theft, damage and loss.',
      'The organizers are not liable for any loss, theft or damage to exhibitor property. Insurance coverage is each exhibitor’s responsibility.',
    ],
  },
  {
    id: 'housekeeping',
    title: 'Housekeeping & waste disposal',
    category: 'Safety',
    points: [
      'Waste bins are provided for daily use within each stall. Dispose of waste in designated areas at the end of each day.',
      'At the close of each day, clear waste and ensure all electrical equipment is turned off.',
      'Leave the stall area in the same condition as when you arrived; remove all display materials, decorations and waste by the end of the dismantling period.',
    ],
  },
  {
    id: 'conduct',
    title: 'Code of conduct & damage responsibility',
    category: 'Safety',
    points: [
      'Exhibitors must maintain professionalism at all times. Offensive or disruptive behaviour may result in removal from the event.',
      'Exhibitors are responsible for any damage to the venue or equipment during setup, exhibition hours or dismantling. Damage charges are invoiced directly to the exhibitor.',
    ],
  },
  {
    id: 'payments',
    title: 'Payments, cancellation & liability',
    category: 'Commercial',
    points: [
      'Full payment of the participation fee is required prior to the event. Payment deadlines must be met to secure stall confirmation; late payments may incur additional charges.',
      'Cancellations more than 30 days before the event are eligible for a partial refund minus a cancellation fee. No refunds for cancellations within 30 days of the event.',
      'Prices on Form B are subject to a service tax as applicable under government law (see Settings for the configured rate).',
      'Payment methods: online bank transfer or DD in favour of “Futurex Trade Fair and Events Pvt. Ltd.” (bank details in Settings).',
      'Force majeure: the organizers are not responsible for loss, damage or delay from events outside their control (natural disasters, strikes, government restrictions). The event may be rescheduled or cancelled with no liability for refunds.',
    ],
  },
  {
    id: 'deposit',
    title: 'Security deposit (Bare scheme)',
    category: 'Commercial',
    points: [
      'Bare scheme exhibitors must deposit a refundable security amount (NPR) with the organizer before the expo begins to receive possession of the stall space.',
      'The deposit is refunded provided no damage or harm is caused by the fabricator to the venue infrastructure.',
      'Note: the source Form C leaves the deposit amount blank — the organizer configures it in Settings.',
    ],
  },
  {
    id: 'travel',
    title: 'Travel & venue access',
    category: 'Logistics',
    points: [
      'Venue: Bhrikuti Mandap Exhibition Hall, centrally located in Kathmandu; accessible by car, taxi and public transport.',
      'By air: Tribhuvan International Airport (TIA) is ~6 km from the venue; take a taxi or pre-arranged hotel shuttle.',
      'By public transport: the nearest bus station is Ratna Park, ~5 minutes’ walk from the venue.',
      'Limited parking is available at the venue; additional paid parking is available nearby. Arrive early to secure a spot.',
    ],
  },
  {
    id: 'customs',
    title: 'Customs, freight & courier',
    category: 'Logistics',
    points: [
      'Exhibitors importing goods into Nepal must prepare all customs documentation: commercial invoice, packing list and any relevant permits/certificates. Work with a local customs agent for compliance.',
      'All freight must arrive in Kathmandu at least 7–10 days before the expo to allow time for customs clearance.',
      'Swift International is the designated logistics partner (customs clearance, storage, on-site delivery). See Contacts.',
      'Any applicable taxes, duty, freight and handling charges are the exhibitor’s responsibility. Ensure goods are insured.',
    ],
  },
  {
    id: 'branding',
    title: 'Venue branding opportunities',
    category: 'Branding',
    points: [
      'Branding inventory includes Main Road branding, Pathway branding (left/right), Tree branding and Triangular standees. Prices include space, installation and flex-with-frame charges.',
      'Artwork must be provided 10 days prior to the exhibition (by 18 Jan 2027).',
      'Inventory is limited and reserved on a first-come basis — reserve via the Branding form in your portal.',
    ],
  },
];
