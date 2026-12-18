import { Component } from "react";
export default class ErrorBoundary extends Component {
state = { failed: false };
static getDerivedStateFromError() { return { failed: true }; }
componentDidCatch(e) { console.error("Neural Core failed", e); }
render() { if (this.state.failed) return <div className="core-label">EIDION NEURAL CORE (3D unavailable)</div>; return this.props.children; }
}
