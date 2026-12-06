// 골든 2: 이진 탐색 트리, 재귀 순회, 높이, 깊은 재귀(스택 1MB 안)
#include <iostream>
using namespace std;

struct T {
  int key;
  T *l = nullptr, *r = nullptr;
};

T* insert(T* t, int k) {
  if (!t) return new T{k};
  if (k < t->key) t->l = insert(t->l, k);
  else t->r = insert(t->r, k);
  return t;
}
void inorder(T* t) {
  if (!t) return;
  inorder(t->l);
  cout << t->key << ' ';
  inorder(t->r);
}
void preorder(T* t) {
  if (!t) return;
  cout << t->key << ' ';
  preorder(t->l);
  preorder(t->r);
}
int height(T* t) { return t ? 1 + max(height(t->l), height(t->r)) : 0; }
long long sumTo(int n) { return n == 0 ? 0 : n + sumTo(n - 1); }

int main() {
  T* root = nullptr;
  for (int k : {50, 30, 70, 20, 40, 60, 80, 35, 45, 65}) root = insert(root, k);
  inorder(root);
  cout << '\n';
  preorder(root);
  cout << '\n';
  cout << "height " << height(root) << '\n';
  cout << "sum " << sumTo(10000) << endl;
  return 0;
}
