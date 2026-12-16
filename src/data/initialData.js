const minutesAgo = (mins) => new Date(Date.now() - mins * 60 * 1000).toISOString();

const SLOT_BLUEPRINT = [
  // Zone A (A-01 to A-08)
  { id: 'A-01', zone: 'Zone A', blockOrder: 1 },
  { id: 'A-02', zone: 'Zone A', blockOrder: 2 },
  { id: 'A-03', zone: 'Zone A', blockOrder: 3 },
  { id: 'A-04', zone: 'Zone A', blockOrder: 4 },
  { id: 'A-05', zone: 'Zone A', blockOrder: 5 },
  { id: 'A-06', zone: 'Zone A', blockOrder: 6 },
  { id: 'A-07', zone: 'Zone A', blockOrder: 7 },
  { id: 'A-08', zone: 'Zone A', blockOrder: 8 },
  // Zone B (B-01 to B-08)
  { id: 'B-01', zone: 'Zone B', blockOrder: 9 },
  { id: 'B-02', zone: 'Zone B', blockOrder: 10 },
  { id: 'B-03', zone: 'Zone B', blockOrder: 11 },
  { id: 'B-04', zone: 'Zone B', blockOrder: 12 },
  { id: 'B-05', zone: 'Zone B', blockOrder: 13 },
  { id: 'B-06', zone: 'Zone B', blockOrder: 14 },
  { id: 'B-07', zone: 'Zone B', blockOrder: 15 },
  { id: 'B-08', zone: 'Zone B', blockOrder: 16 },
  // Zone C (C-01 to C-08)
  { id: 'C-01', zone: 'Zone C', blockOrder: 17 },
  { id: 'C-02', zone: 'Zone C', blockOrder: 18 },
  { id: 'C-03', zone: 'Zone C', blockOrder: 19 },
  { id: 'C-04', zone: 'Zone C', blockOrder: 20 },
  { id: 'C-05', zone: 'Zone C', blockOrder: 21 },
  { id: 'C-06', zone: 'Zone C', blockOrder: 22 },
  { id: 'C-07', zone: 'Zone C', blockOrder: 23 },
  { id: 'C-08', zone: 'Zone C', blockOrder: 24 },
];

export function createInitialData() {
  // Intentionally leave A-03 and A-06 open while A-04/A-05/B-01/B-02 are occupied
  // so First Fit immediately demonstrates allocating the earliest free gap (A-03).
  const activeOccupants = {
    'A-01': {
      ownerName: 'Aarav Sharma',
      vehicleNumber: 'MH-12-DE-4821',
      vehicleType: 'Car',
      entryTime: minutesAgo(145),
    },
    'A-02': {
      ownerName: 'Priya Nair',
      vehicleNumber: 'KA-05-MN-3310',
      vehicleType: 'Car',
      entryTime: minutesAgo(118),
    },
    'A-04': {
      ownerName: 'Rohan Verma',
      vehicleNumber: 'DL-04-CA-9012',
      vehicleType: 'Bike',
      entryTime: minutesAgo(96),
    },
    'A-05': {
      ownerName: 'Sneha Kulkarni',
      vehicleNumber: 'MH-14-GT-7745',
      vehicleType: 'Car',
      entryTime: minutesAgo(84),
    },
    'A-07': {
      ownerName: 'Vikram Patel',
      vehicleNumber: 'GJ-01-RX-2190',
      vehicleType: 'Car',
      entryTime: minutesAgo(62),
    },
    'B-01': {
      ownerName: 'Ananya Iyer',
      vehicleNumber: 'TN-09-BK-5508',
      vehicleType: 'Bike',
      entryTime: minutesAgo(51),
    },
    'B-02': {
      ownerName: 'Kabir Mehta',
      vehicleNumber: 'MH-02-LP-6183',
      vehicleType: 'Car',
      entryTime: minutesAgo(39),
    },
    'B-04': {
      ownerName: 'Divya Joshi',
      vehicleNumber: 'RJ-14-CV-1104',
      vehicleType: 'Car',
      entryTime: minutesAgo(27),
    },
    'C-01': {
      ownerName: 'Siddharth Rao',
      vehicleNumber: 'TS-08-EV-8832',
      vehicleType: 'Bike',
      entryTime: minutesAgo(18),
    },
    'C-03': {
      ownerName: 'Meera Krishnan',
      vehicleNumber: 'KL-07-AQ-4429',
      vehicleType: 'Car',
      entryTime: minutesAgo(9),
    },
  };

  const slots = SLOT_BLUEPRINT.map((slot) => {
    const occupant = activeOccupants[slot.id];
    if (!occupant) {
      return {
        ...slot,
        status: 'available',
        vehicle: null,
      };
    }

    return {
      ...slot,
      status: 'occupied',
      vehicle: { ...occupant },
    };
  });

  const activeHistory = slots
    .filter((slot) => slot.status === 'occupied')
    .map((slot, index) => ({
      id: `REC-ACT-${index + 1}`,
      vehicleNumber: slot.vehicle.vehicleNumber,
      ownerName: slot.vehicle.ownerName,
      vehicleType: slot.vehicle.vehicleType,
      slotId: slot.id,
      entryTime: slot.vehicle.entryTime,
      exitTime: null,
      status: 'Active',
    }));

  const completedHistory = [
    {
      id: 'REC-CMP-1',
      vehicleNumber: 'MH-01-XY-2044',
      ownerName: 'Nikhil Deshmukh',
      vehicleType: 'Car',
      slotId: 'A-03',
      entryTime: minutesAgo(210),
      exitTime: minutesAgo(75),
      status: 'Completed',
    },
    {
      id: 'REC-CMP-2',
      vehicleNumber: 'KA-01-HB-9914',
      ownerName: 'Pooja Reddy',
      vehicleType: 'Bike',
      slotId: 'A-06',
      entryTime: minutesAgo(185),
      exitTime: minutesAgo(42),
      status: 'Completed',
    },
    {
      id: 'REC-CMP-3',
      vehicleNumber: 'UP-32-MK-7312',
      ownerName: 'Arjun Tiwari',
      vehicleType: 'Car',
      slotId: 'B-03',
      entryTime: minutesAgo(240),
      exitTime: minutesAgo(130),
      status: 'Completed',
    },
    {
      id: 'REC-CMP-4',
      vehicleNumber: 'WB-06-TR-3087',
      ownerName: 'Ishita Sen',
      vehicleType: 'Car',
      slotId: 'C-02',
      entryTime: minutesAgo(160),
      exitTime: minutesAgo(65),
      status: 'Completed',
    },
  ];

  // Sort newest entry first
  const history = [...activeHistory, ...completedHistory].sort(
    (a, b) => new Date(b.entryTime) - new Date(a.entryTime)
  );

  const notifications = [
    {
      id: 'NOTIF-1',
      type: 'success',
      title: 'System Initialized',
      message: '24 parking slots loaded across Zones A, B, and C. Next First-Fit slot: A-03.',
      timestamp: minutesAgo(9),
      read: false,
    },
    {
      id: 'NOTIF-2',
      type: 'info',
      title: 'Slot A-06 Released',
      message: 'KA-01-HB-9914 exited and freed slot A-06 for First-Fit reuse.',
      timestamp: minutesAgo(42),
      read: true,
    },
  ];

  return { slots, history, notifications };
}
