import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let displayMsg = 'حدث خطأ غير متوقع أثناء مزامنة البيانات.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        if (parsed.error.includes('Quota exceeded')) {
          displayMsg = 'تم بلوغ الحد اليومي المجاني لقاعدة البيانات؛ سيتجدد تلقائياً غداً.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          displayMsg = 'ليس لديك صلاحية تنفيذ هذا الإجراء أو الجلسة بحاجة لتحديث.';
        } else {
          displayMsg = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        displayMsg = error.message;
      }
    }
    return { hasError: true, message: displayMsg };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Nesma ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-[#F7F3EA] dark:bg-[#121815] p-6"
        >
          <div className="max-w-md w-full bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#9B3B48] mx-auto" />
            <h2 className="text-lg font-extrabold text-[#26332D] dark:text-white">
              نعتذر، توقف العرض مؤقتاً
            </h2>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="min-h-[44px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>المحاولة مجدداً</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-semibold text-[#54635C] dark:text-[#9BB0A5]"
              >
                تحديث الصفحة
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
