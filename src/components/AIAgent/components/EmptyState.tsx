import React from 'react';
import { useTranslation } from 'react-i18next';

interface SuggestedTask {
  id: string;
  title: string;
  description: string;
  images: string[];
}

interface EmptyStateProps {
  suggestedTasks: SuggestedTask[];
  onUseTask: (task: SuggestedTask) => void;
}

/**
 * 空状态组件
 * 显示欢迎信息和推荐任务卡片
 */
const EmptyState: React.FC<EmptyStateProps> = ({ suggestedTasks, onUseTask }) => {
  const { t } = useTranslation();

  return (
    <>
      <div className="flex-1"></div>
      {/* 欢迎信息 */}
      <div className="agent-welcome-section">
        <div className="agent-logo">
          <div className="agent-logo-circle">LO</div>
        </div>
        <div className="agent-welcome-title">{t('aiAgent.welcome')}</div>
        <div className="agent-welcome-subtitle">{t('aiAgent.welcomeSubtitle')}</div>
      </div>

      {/* 推荐任务卡片 */}
      <div className="agent-suggested-tasks">
        {suggestedTasks.map((task) => (
          <div key={task.id} className="suggested-task-card">
            <div className="task-card-content">
              <div className="task-card-text">
                <div className="task-card-title">{task.title}</div>
                <div className="task-card-description">{task.description}</div>
                <div className="task-card-actions">
                  <button
                    className="task-use-btn"
                    onClick={() => onUseTask(task)}
                  >
                    {t('aiAgent.use')}
                  </button>
                </div>
              </div>
              <div className="task-card-images">
                {task.images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`task-image ${idx === 0 ? 'task-image-center' : idx === 1 ? 'task-image-left' : 'task-image-right'}`}
                    style={{
                      transform: idx === 0
                        ? 'translate(51px, 12px) rotate(0deg)'
                        : idx === 1
                        ? 'translate(17px, 32px) rotate(-15deg)'
                        : 'translate(97px, 32px) rotate(15deg)',
                      zIndex: 3 - idx,
                    }}
                  >
                    <img src={img} alt={task.title} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
        <button className="agent-switch-btn">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="15" fill="none" viewBox="0 0 14 15">
            <path fill="#86909C" d="M12.67 5.062a.17.17 0 0 1 .284.046q.142.354.245.73a6.42 6.42 0 0 1-4.222 7.767q-.156.05-.316.093a6.42 6.42 0 0 1-6.67-2.188.23.23 0 0 1 .002-.285l.37-.463a.245.245 0 0 1 .383.01 5.37 5.37 0 0 0 5.643 1.912l.214-.063a5.37 5.37 0 0 0 3.76-4.887l-1.416-.37a.175.175 0 0 1-.087-.287zm-7.33-3.76a6.42 6.42 0 0 1 6.67 2.188.23.23 0 0 1-.003.285l-.37.462a.244.244 0 0 1-.383-.008 5.368 5.368 0 0 0-9.617 3.037l.004.006 1.406.376a.176.176 0 0 1 .088.284l-1.772 2.074a.17.17 0 0 1-.287-.043A6.4 6.4 0 0 1 .693 6.31a6.43 6.43 0 0 1 4.021-4.807q.305-.115.625-.201"/>
          </svg>
          <span className="agent-switch-text">{t('aiAgent.switch')}</span>
        </button>
      </div>
    </>
  );
};

export default EmptyState;
