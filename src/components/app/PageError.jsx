import { Component } from "react";
import Button from "@/components/ui/Button";

// Keeps the header and footer up when a page fails to load, often a chunk gone
// after a deploy. Reloading fetches the current files.
export default class PageError extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="page-shell py-28 text-center">
        <h1 className="font-display text-3xl font-semibold">
          This page did not finish loading
        </h1>
        <p className="mx-auto mt-3 max-w-md text-ink-muted">
          Something went missing on the way over. Loading it again usually sorts
          it out.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button as="button" onClick={() => location.reload()}>
            Try Again
          </Button>
          <Button href="/" variant="outline">
            Go Home
          </Button>
        </div>
      </div>
    );
  }
}
