export const siteUrl = 'https://garageremade.ca';
export const assets = '/design-system/assets';
export const business = {
  email: 'info@GarageRemade.ca', phone: '416-567-4744', tel: '+14165674744',
  street: '7711 Yonge St., Unit 201C', city: 'Thornhill, ON',
};

export const services = [
  {
    slug: 'garage-flooring', title: 'Garage flooring', image: 'floor-concept.jpg',
    alt: 'An illustrated garage with a clean, speckled floor finish',
    intro: 'Make the parking bay easier to clean and more comfortable to use every day.',
    detail: 'We look at the concrete, the condition of the existing surface and how the garage is used before recommending a finish.',
    points: ['Check concrete condition and identify repairs or preparation.', 'Review finish, texture and everyday care.', 'Plan access and the return-to-use window before installation.'],
  },
  {
    slug: 'garage-cabinetry', title: 'Cabinetry and workbenches', image: 'cabinet-concept.jpg',
    alt: 'An illustrated garage workbench with fitted base and wall cabinets',
    intro: 'Give tools and supplies a place of their own without losing usable parking space.',
    detail: 'We plan cabinet depth, door clearance and worktop space around what you use and what needs to stay accessible.',
    points: ['Choose closed storage where you want less visual clutter.', 'Size a worktop to the tasks you want to do.', 'Plan cabinet doors and drawers around vehicle clearance.'],
  },
  {
    slug: 'garage-storage', title: 'Wall and overhead storage', image: 'garage-concept.jpg',
    alt: 'An illustrated garage with bikes and garden tools stored on the wall',
    intro: 'Get bikes, tools and seasonal gear off the floor and keep the things you need close by.',
    detail: 'We look at your gear, the garage structure, the door travel and how you get in and out before suggesting where things should go.',
    points: ['Use wall space for frequently used gear.', 'Find places for seasonal items that preserve clearance.', 'Confirm mounting conditions and access before specifying racks.'],
  },
  {
    slug: 'lighting-and-finishes', title: 'Lighting and finishes', image: 'cabinet-concept.jpg',
    alt: 'An illustrated garage with task lighting above a worktop',
    intro: 'Make it easier to see while parking, working or finding something on the shelf.',
    detail: 'We consider general lighting, task areas and wall finishes together so the garage feels brighter and is easier to keep tidy.',
    points: ['Identify dark areas around the vehicle, shelves and workbench.', 'Choose finishes appropriate for everyday garage use.', 'Confirm the electrical scope and any site requirements during the walkthrough.'],
  },
  {
    slug: 'garage-makeovers', title: 'Complete garage renovations', image: 'garage-concept.jpg',
    alt: 'An illustrated finished garage with lighting, fitted cabinets and clear parking space',
    intro: 'Bring the floor, storage, lighting and finishes together in one plan.',
    detail: 'We start with how you want to use the space, then coordinate the agreed work and check the details at handover.',
    points: ['Plan parking, circulation, storage and work areas in one layout.', 'Review the scope, finish selections and installation window together.', 'Walk through the completed space and talk through care.'],
  },
] as const;

export const publicPages = ['/', '/services', '/projects', '/process', '/about', '/consultation', '/privacy'] as const;

export const processSteps = [
  { title: 'Consultation', description: 'Walk through the garage and talk about what you need to park, store or do there.' },
  { title: 'Plan and quote', description: 'Review the work, finish selections, scope and installation window together.' },
  { title: 'Installation', description: 'One team coordinates the agreed work and keeps you informed as it progresses.' },
  { title: 'Handover', description: 'Review the finished garage and go over how to care for it.' },
] as const;

export const projectConcepts = [
  { title: 'Make room to park', image: 'garage-concept.jpg', alt: services[2].alt, body: 'Move bikes and tools to the wall to open up the parking bay and the path around it.' },
  { title: 'Set up a work zone', image: 'cabinet-concept.jpg', alt: services[1].alt, body: 'Group the tools you reach for most around a worktop with better task lighting.' },
  { title: 'Make the floor easier to care for', image: 'floor-concept.jpg', alt: services[0].alt, body: 'Start with a durable, easy-to-clean surface and build out the rest of the space when you’re ready.' },
] as const;
