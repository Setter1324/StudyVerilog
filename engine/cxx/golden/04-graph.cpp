// 골든 4: 인접 리스트, BFS, DFS(재귀), Dijkstra(배열), 2차원 배열
#include <iostream>
#include <vector>
using namespace std;

const int INF = 1000000;
vector<vector<int>> adj = {{1, 2}, {0, 3, 4}, {0, 5, 6}, {1, 7}, {1, 7}, {2, 7}, {2, 7}, {3, 4, 5, 6}};
bool seen[8];

void dfs(int v) {
  seen[v] = true;
  cout << v << ' ';
  for (int w : adj[v])
    if (!seen[w]) dfs(w);
}

int main() {
  dfs(0);
  cout << '\n';
  bool vis[8] = {};
  int q[8], f = 0, r = 0;
  q[r++] = 0;
  vis[0] = true;
  while (f < r) {
    int v = q[f++];
    cout << v << ' ';
    for (int w : adj[v])
      if (!vis[w]) {
        vis[w] = true;
        q[r++] = w;
      }
  }
  cout << '\n';
  int len[4][4] = {{0, 4, 1, INF}, {INF, 0, INF, 1}, {INF, 2, 0, 5}, {INF, INF, INF, 0}};
  int dist[4];
  bool s[4] = {true};
  for (int i = 0; i < 4; i++) dist[i] = len[0][i];
  for (int k = 0; k < 2; k++) {
    int u = -1;
    for (int w = 0; w < 4; w++)
      if (!s[w] && (u < 0 || dist[w] < dist[u])) u = w;
    s[u] = true;
    for (int w = 0; w < 4; w++)
      if (!s[w] && dist[u] + len[u][w] < dist[w]) dist[w] = dist[u] + len[u][w];
  }
  for (int d : dist) cout << d << ' ';
  cout << endl;
  return 0;
}
