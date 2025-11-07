import React from 'react';

interface Step {
  stepId: string;
  title: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

interface PlanContentProps {
  jobId: string;
  title: string;
  steps: Step[];
}

const PlanContent: React.FC<PlanContentProps> = ({ title, steps }) => {
  const getStepIcon = (status: Step['status']) => {
    switch (status) {
      case 'completed':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="17" fill="none" viewBox="0 0 16 17">
            <path fill="#2F3640" d="m11.957 6.562-3.477 3.53-1.062 1.061-1.063-1.06-2.117-2.121 1.063-1.06L7.418 9.03l3.48-3.53z"></path>
          </svg>
        );
      case 'running':
        return (
          <div className="flex h-4 w-4 items-center justify-center">
            <div className="h-3 w-3 animate-spin rounded-full border-2 border-[#2F3640] border-t-transparent"></div>
          </div>
        );
      case 'failed':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="17" fill="none" viewBox="0 0 16 17">
            <path fill="#ef4444" d="M8 2.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 1.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM6.5 7.25a.75.75 0 0 1 1.5 0v2.5a.75.75 0 0 1-1.5 0v-2.5zm2.5 0a.75.75 0 0 1 1.5 0v2.5a.75.75 0 0 1-1.5 0v-2.5z"></path>
          </svg>
        );
      default: // pending
        return (
          <div className="h-4 w-4 rounded-full border-2 border-[#A4A9B2]"></div>
        );
    }
  };

  const getStepStatusColor = (status: Step['status']) => {
    switch (status) {
      case 'completed':
        return 'text-[#2F3640]';
      case 'running':
        return 'text-[#147DFF]';
      case 'failed':
        return 'text-[#ef4444]';
      default:
        return 'text-[#A4A9B2]';
    }
  };

  return (
    <div className="relative overflow-hidden transition-[height,width] rounded-xl bg-gradient-to-br from-[rgba(82,109,135,0.07)] via-[7.08%] to-[rgba(255,255,255,0.1)] via-[57.34%]">
      <div className="w-full flex flex-col p-3">
        <div className="cursor-pointer flex items-center justify-between text-[12px] text-[#A4A9B2] collapsable-tool-use-header">
          <div className="max-w-full h-4 flex items-center gap-1 transition-color">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" className="flex-shrink-0">
              <path fill="currentColor" d="M10.5 18.188a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-1.143a1.5 1.5 0 0 1 1.5-1.5h4.5zm9-4.143a1.5 1.5 0 0 1-1.5 1.5h-7.5v-1.14a3 3 0 0 1 3-3h6zm-9-2.76a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-1.142a1.5 1.5 0 0 1 1.5-1.5h4.5zm8.999-4.142a1.5 1.5 0 0 1-1.5 1.5H10.5V7.5a3 3 0 0 1 3-3h5.999z"></path>
            </svg>
            <div className="inline-block min-w-2 whitespace-nowrap" style={{ maxWidth: 'calc(100%)' }}>
              <p className="agent-chat-session-title overflow-hidden text-ellipsis font-[Poppins] font-medium">{title}</p>
            </div>
          </div>
          <div className="flex flex-shrink-0 items-center justify-end gap-1">
            <button className="" style={{ transform: 'rotate(180deg)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5.334 6.666 8 9.333l2.667-2.667"></path>
              </svg>
            </button>
          </div>
        </div>
        <div className="mt-3 flex max-w-full flex-col gap-2 overflow-hidden empty:hidden">
          <div className="flex w-full flex-col gap-4 pt-1 empty:hidden">
            {steps.map((step, stepIdx) => (
              <div key={step.stepId} className="flex gap-2">
                <div className="flex w-5 flex-shrink-0 flex-col items-center gap-1">
                  <div className="flex h-6 w-full flex-shrink-0 items-center justify-center">
                    {getStepIcon(step.status)}
                  </div>
                  {stepIdx < steps.length - 1 && (
                    <div className={`h-full w-0.5 ${step.status === 'completed' ? 'bg-[#2F3640]' : 'bg-[#E5E6EC]'}`}></div>
                  )}
                </div>
                <div className="flex cursor-text select-text flex-col gap-1 text-sm">
                  <span className={`text-[15px] font-semibold leading-[1.6] ${getStepStatusColor(step.status)}`}>
                    {step.title}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlanContent;

