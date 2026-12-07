'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface WebGLErrorBoundaryProps {
  moduleName: string;
  children: React.ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

export default class WebGLErrorBoundary extends React.Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  public constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#0E0E10] text-[#ECEBE6] p-6 text-center font-mono">
          <AlertTriangle className="w-6 h-6 text-[#FF4D00] mb-2" />
          <div className="text-xs font-bold tracking-widest text-[#FF4D00]">
            {this.props.moduleName} // WEBGL CONTEXT INTERRUPTED
          </div>
          <p className="text-[10px] text-[#9A9992] max-w-xs mt-1.5 leading-relaxed">
            Hardware GPU context could not initialize or was reclaimed by the host browser.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-3 inline-flex items-center gap-1.5 rounded bg-[#FF4D00] text-[#121212] px-3 py-1.5 text-[10px] font-bold tracking-wider cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            RE-INITIALIZE GPU CONTEXT
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
