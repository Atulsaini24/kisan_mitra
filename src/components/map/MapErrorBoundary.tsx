import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class MapErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error in Map component:', error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <Card className="h-full flex items-center justify-center bg-red-50 p-6">
                    <div className="text-center">
                        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                        <h3 className="text-lg font-bold text-red-900 mb-2">Map Failed to Load</h3>
                        <p className="text-sm text-red-700 mb-4 max-w-md mx-auto">
                            {this.state.error?.message || 'An unexpected error occurred while loading the map.'}
                        </p>
                        <Button
                            variant="outline"
                            className="border-red-200 hover:bg-red-100 text-red-900"
                            onClick={() => this.setState({ hasError: false })}
                        >
                            Try Again
                        </Button>
                    </div>
                </Card>
            );
        }

        return this.props.children;
    }
}
