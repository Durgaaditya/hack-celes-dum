// Mock categories, issues, and user profile
const CATEGORIES = [
  { id: 1, name: 'Pothole', icon: '🕳️' },
  { id: 2, name: 'Streetlight', icon: '💡' },
  { id: 3, name: 'Garbage', icon: '🗑️' },
  { id: 4, name: 'Water Leakage', icon: '🚰' },
  { id: 5, name: 'Sewer', icon: '🧱' }
];

const MOCK_USER = { id: 'user-1', name: 'Asha', role: 'citizen' };

let MOCK_ISSUES = [
  {
    id: 'i-1', ticket_code: 'CG-1A2B', category_id: 1, description: 'Large pothole near school gate',
    status: 'received', priority: 2, upvotes: 4,
    address: 'Ward 12, Sakchi',
    location: { lat: 22.804, lng: 86.202 },
    created_at: new Date(Date.now() - 1000*60*60).toISOString(),
    events: [
      { state: 'received', message: 'Report received', at: new Date(Date.now()-1000*60*60).toISOString() }
    ]
  },
  {
    id: 'i-2', ticket_code: 'CG-7F9C', category_id: 3, description: 'Overflowing garbage bin',
    status: 'in_progress', priority: 2, upvotes: 9,
    address: 'Bistupur market',
    location: { lat: 22.803, lng: 86.199 },
    created_at: new Date(Date.now() - 1000*60*60*5).toISOString(),
    events: [
      { state: 'received', message: 'Report received', at: new Date(Date.now()-1000*60*60*5).toISOString() },
      { state: 'assigned', message: 'Assigned to worker #42', at: new Date(Date.now()-1000*60*60*4).toISOString() },
      { state: 'in_progress', message: 'Cleaning team dispatched', at: new Date(Date.now()-1000*60*60*2).toISOString() }
    ]
  },
  {
    id: 'i-3', ticket_code: 'CG-3D8E', category_id: 2, description: 'Streetlight not working for 3 days',
    status: 'resolved', priority: 3, upvotes: 2,
    address: 'Kadma park',
    location: { lat: 22.805, lng: 86.205 },
    created_at: new Date(Date.now() - 1000*60*60*24).toISOString(),
    events: [
      { state: 'received', message: 'Report received', at: new Date(Date.now()-1000*60*60*24).toISOString() },
      { state: 'assigned', message: 'Electrician assigned', at: new Date(Date.now()-1000*60*60*22).toISOString() },
      { state: 'in_progress', message: 'Bulb replaced', at: new Date(Date.now()-1000*60*60*20).toISOString() },
      { state: 'resolved', message: 'Light restored', at: new Date(Date.now()-1000*60*60*18).toISOString() }
    ]
  }
];

function nextTicketCode() {
  const rnd = Math.random().toString(16).slice(2, 6).toUpperCase();
  return `CG-${rnd}`;
}
