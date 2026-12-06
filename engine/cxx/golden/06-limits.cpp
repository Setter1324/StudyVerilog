// 골든 6: 종료 코드와 표준 오류. 스택을 넘기는 재귀는 run-limits에서 따로 본다
#include <cstdlib>
#include <iostream>
using namespace std;
int main() {
  cout << "before" << endl;
  cerr << "to stderr" << endl;
  int* p = new int[1000];
  for (int i = 0; i < 1000; i++) p[i] = i;
  long long s = 0;
  for (int i = 0; i < 1000; i++) s += p[i];
  delete[] p;
  cout << s << endl;
  return 3;
}
