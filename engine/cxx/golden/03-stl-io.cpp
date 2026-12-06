// 골든 3: vector, queue, priority_queue, string, sort, iomanip, 표준 입력
#include <algorithm>
#include <iomanip>
#include <iostream>
#include <queue>
#include <string>
#include <vector>
using namespace std;

int main() {
  int n;
  cin >> n;
  vector<int> v(n);
  for (int& x : v) cin >> x;
  sort(v.begin(), v.end());
  for (int x : v) cout << setw(4) << x;
  cout << '\n';
  priority_queue<int> pq(v.begin(), v.end());
  while (!pq.empty()) {
    cout << pq.top() << (pq.size() > 1 ? "," : "\n");
    pq.pop();
  }
  queue<string> q;
  string w;
  while (cin >> w) q.push(w);
  cout << q.size() << ' ' << q.front() << ' ' << q.back() << '\n';
  cout << fixed << setprecision(2) << 41.0 / 11 << '\n';
  printf("%d %s\n", 7, "printf");
  return 0;
}
