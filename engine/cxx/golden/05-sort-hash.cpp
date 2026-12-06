// 골든 5: 삽입 정렬, 병합 정렬, 퀵 정렬, 선형 탐사 해시, 클래스와 연산자
#include <cstring>
#include <iostream>
using namespace std;

void insertion(int* a, int n) {
  for (int j = 1; j < n; j++) {
    int x = a[j], i = j - 1;
    while (i >= 0 && a[i] > x) a[i + 1] = a[i], i--;
    a[i + 1] = x;
  }
}
void merge(int* a, int f, int m, int l) {
  int t[16], i = f, j = m + 1, k = 0;
  while (i <= m && j <= l) t[k++] = a[i] <= a[j] ? a[i++] : a[j++];
  while (i <= m) t[k++] = a[i++];
  while (j <= l) t[k++] = a[j++];
  for (k = 0; k < l - f + 1; k++) a[f + k] = t[k];
}
void msort(int* a, int f, int l) {
  if (f >= l) return;
  int m = (f + l) / 2;
  msort(a, f, m);
  msort(a, m + 1, l);
  merge(a, f, m, l);
}
int split(int* a, int l, int r) {
  int x = a[l], s = l;
  for (int i = l + 1; i <= r; i++)
    if (a[i] < x) swap(a[++s], a[i]);
  swap(a[l], a[s]);
  return s;
}
void qsort2(int* a, int l, int r) {
  if (l >= r) return;
  int p = split(a, l, r);
  qsort2(a, l, p - 1);
  qsort2(a, p + 1, r);
}
struct Table {
  const char* slot[13] = {};
  int h(const char* k) const { return (k[0] - 'a') % 13; }
  int put(const char* k) {
    int i = h(k), probes = 1;
    while (slot[i]) i = (i + 1) % 13, probes++;
    slot[i] = k;
    return probes;
  }
};
void show(const int* a, int n) {
  for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? ' ' : '\n');
}
int main() {
  int a[] = {10, 7, 9, 21, 8, 12}, b[6], c[6];
  memcpy(b, a, sizeof a);
  memcpy(c, a, sizeof a);
  insertion(a, 6);
  show(a, 6);
  msort(b, 0, 5);
  show(b, 6);
  int d[] = {7, 2, 9, 4, 3, 8};
  split(d, 0, 5);
  show(d, 6);
  qsort2(c, 0, 5);
  show(c, 6);
  Table t;
  for (const char* k : {"acos", "atoi", "char", "ceil", "cos"}) cout << t.put(k) << ' ';
  cout << endl;
  return 0;
}
