import { Component, type ReactNode } from 'react';

/**
 * 따로 받는 화면 묶음을 받지 못했을 때(연결이 끊겼거나, 열어 둔 사이에 사이트가 새 판으로 바뀌어 옛 파일이 없을 때)
 * 빈 화면 대신 fallback을 보여 준다. 새로 고침하면 새 판을 받는다.
 */
export class LoadBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
