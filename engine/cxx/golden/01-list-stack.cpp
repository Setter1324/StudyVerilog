// 골든 1: 연결 리스트, 템플릿 스택(용량 두 배), 원형 큐, new/delete
#include <iostream>
#include <string>
using namespace std;

struct Node {
  int data;
  Node* link;
};

template <class T>
class Stack {
  T* a;
  int top = -1, cap = 1;

 public:
  Stack() : a(new T[1]) {}
  ~Stack() { delete[] a; }
  void push(const T& x) {
    if (top == cap - 1) {
      T* b = new T[2 * cap];
      for (int i = 0; i < cap; i++) b[i] = a[i];
      delete[] a;
      a = b;
      cap *= 2;
    }
    a[++top] = x;
  }
  T pop() { return a[top--]; }
  bool empty() const { return top < 0; }
  int capacity() const { return cap; }
};

int main() {
  Node* first = nullptr;
  for (int i = 1; i <= 5; i++) first = new Node{i * 10, first};
  for (Node* p = first; p; p = p->link) cout << p->data << ' ';
  cout << '\n';
  // 뒤집기
  Node *p = first, *q = nullptr;
  while (p) {
    Node* r = q;
    q = p;
    p = p->link;
    q->link = r;
  }
  first = q;
  for (Node* p = first; p; p = p->link) cout << p->data << ' ';
  cout << '\n';
  while (first) {
    Node* d = first;
    first = first->link;
    delete d;
  }
  Stack<string> s;
  for (string x : {"A", "B", "C", "D", "E"}) s.push(x);
  cout << "cap " << s.capacity() << '\n';
  while (!s.empty()) cout << s.pop();
  cout << '\n';
  int q2[4], front = 0, rear = 0;
  for (int i = 1; i <= 6; i++) {
    if ((rear + 1) % 4 == front) {
      cout << "full at " << i << '\n';
      front = (front + 1) % 4;
    }
    rear = (rear + 1) % 4;
    q2[rear] = i;
  }
  for (int i = (front + 1) % 4; i != (rear + 1) % 4; i = (i + 1) % 4) cout << q2[i] << ' ';
  cout << endl;
  return 0;
}
