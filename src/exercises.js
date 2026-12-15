export const bugs = [
  { id:'search-v1', title:'Find an index', goal:'Return the index of a target in a sorted array, or −1.',
    sample:'find([1, 3], 3) returned −1. Expected 1.', boundary:'find([7], 7) must return 0; find([], 7) must return −1.',
    code:`static int find(int[] a, int target) {
  int left = 0, right = a.length - 1;
  while (left < right) {
    int mid = left + (right - left) / 2;
    if (a[mid] == target) return mid;
    if (a[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}` },
  { id:'warmer-v1', title:'Wait for warmth', goal:'Count days to a strictly warmer temperature. Use 0 if there is none.',
    sample:'waits([23, 23]) returned [1, 0]. Expected [0, 0].', boundary:'waits([12, 12, 13]) must return [2, 1, 0]; waits([5]) must return [0].',
    code:`static int[] waits(int[] days) {
  var open = new java.util.ArrayDeque<Integer>();
  int[] wait = new int[days.length];
  for (int i = 0; i < days.length; i++) {
    while (!open.isEmpty() && days[i] >= days[open.peek()]) {
      int j = open.pop();
      wait[j] = i - j;
    }
    open.push(i);
  }
  return wait;
}` },
  { id:'mean-v1', title:'Two-value average', goal:'Find the arithmetic mean of two integers without rounding or overflow.',
    sample:'mean(3, 4) returned 3.0. Expected 3.5.', boundary:'mean(2147483647, 2147483647) must return 2147483647.0; mean(−1, 0) must return −0.5.',
    code:`static double mean(int a, int b) {
  return (a + b) / 2;
}` }
]

export const fixtures = [
  { id:'missing-v1', label:'Missing matches', rows:[[1,1,'A'],[2,1,'B']], expected:['1,2','2,0','3,0'] },
  { id:'added-v1', label:'One more enrollment', rows:[[1,1,'A'],[2,1,'B'],[3,3,'A']], expected:['1,2','2,0','3,1'] },
  { id:'ties-v1', label:'Repeated courses, nulls and ties', rows:[[1,1,'A'],[2,1,'A'],[3,2,null],[4,2,'B'],[5,null,'C']],
    expected:['1,2','2,2','3,0'] }
]

export function rowDiff(expected, answer) {
  const missing = expected.slice(), extra = []
  for (const row of answer.split('\n').map(s => s.trim().replace(/\s*,\s*/g,',')).filter(Boolean)) {
    const i = missing.indexOf(row)
    if (i === -1) extra.push(row)
    else missing.splice(i,1)
  }
  return {missing,extra}
}
