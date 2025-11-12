import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Select, Button, Modal, Form, Input } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../store/projectStore';
import { useLanguageStore } from '../store/languageStore';
import { Project } from '../types/project';
import './ProjectList.css';

const ProjectList = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language, toggleLanguage } = useLanguageStore();
  const { projects, isLoading, fetchProjects, createProject, deleteProject } = useProjectStore();
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    project: Project;
  } | null>(null);
  const [sortBy, setSortBy] = useState<'recent' | 'created' | 'name'>('recent');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const handleNewProject = () => {
    setIsModalOpen(true);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const newProject = await createProject(values.title, values.description);
      form.resetFields();
      setIsModalOpen(false);
      navigate(`/project/${newProject.id}`);
    } catch (error) {
      console.error('Failed to create project:', error);
    }
  };

  const handleModalCancel = () => {
    form.resetFields();
    setIsModalOpen(false);
  };

  const handleProjectClick = (projectId: string) => {
    navigate(`/project/${projectId}`);
  };

  const handleContextMenu = (e: React.MouseEvent, project: Project) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      project,
    });
  };

  const handleDeleteProject = async (projectId: string) => {
    if (window.confirm(t('projectList.deleteConfirm'))) {
      try {
        await deleteProject(projectId);
      } catch (error) {
        console.error('Failed to delete project:', error);
      }
    }
    setContextMenu(null);
  };

  const sortedProjects = [...projects].sort((a, b) => {
    if (sortBy === 'recent') {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    } else if (sortBy === 'created') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return a.title.localeCompare(b.title);
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return t('projectList.today');
    } else if (diffInHours < 48) {
      return t('projectList.yesterday');
    } else if (diffInHours < 168) {
      return t('projectList.daysAgo', { count: Math.floor(diffInHours / 24) });
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="project-list-page">
      <div className="project-list-container">
        {/* Header */}
        <div className="project-list-header">
          <h1 className="project-list-title">
            {t('projectList.welcome')} <span className="project-list-title-brand">{t('projectList.brand')}</span>
          </h1>
          <div className="header-actions">
            <button className="icon-button" title="Language / 语言" onClick={toggleLanguage}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span style={{ marginLeft: '4px', fontSize: '12px' }}>{language === 'zh' ? '中' : 'EN'}</span>
            </button>
            <button className="icon-button" title="Settings">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v6m0 6v6m9-9h-6m-6 0H3" />
              </svg>
            </button>
            <button className="icon-button" title="AI Assistant">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </button>
            <div className="user-avatar" title="User Profile">
              Z
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="project-list-content">
          {/* Controls */}
          <div className="project-list-controls">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleNewProject}
              size="large"
            >
              {t('projectList.newProject')}
            </Button>

            <Select
              value={sortBy}
              onChange={(value) => setSortBy(value)}
              options={[
                { value: 'recent', label: t('projectList.sortBy.recent') },
                { value: 'created', label: t('projectList.sortBy.created') },
                { value: 'name', label: t('projectList.sortBy.name') },
              ]}
              style={{ width: 160 }}
            />
          </div>

        {/* Loading State */}
        {isLoading && projects.length === 0 && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p className="loading-text">{t('projectList.loading')}</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && projects.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-card">
              <div className="empty-state-icons">
                <span className="empty-state-icon">✨</span>
                <span className="empty-state-icon">✨</span>
              </div>
              <p className="empty-state-text">{t('projectList.emptyState')}</p>
            </div>
          </div>
        )}

        {/* Projects Grid */}
        {!isLoading && projects.length > 0 && (
          <div className="projects-grid">
            {sortedProjects.map((project) => (
              <div
                key={project.id}
                className="project-card"
                onClick={() => handleProjectClick(project.id)}
                onContextMenu={(e) => handleContextMenu(e, project)}
              >
                <div className="project-card-thumbnail">
                  {project.thumbnail ? (
                    <img src={project.thumbnail} alt={project.title} />
                  ) : (
                    <div className="project-card-placeholder">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="7" height="7" rx="1" />
                        <rect x="14" y="3" width="7" height="7" rx="1" />
                        <rect x="3" y="14" width="7" height="7" rx="1" />
                        <rect x="14" y="14" width="7" height="7" rx="1" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="project-card-content">
                  <div className="project-card-info">
                    <h3 className="project-card-title">{project.title}</h3>
                    <p className="project-card-date">{formatDate(project.updatedAt)}</p>
                  </div>
                  <div className="project-card-actions">
                    <button
                      className="project-card-menu-btn"
                      onClick={(e) => handleContextMenu(e, project)}
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="12" cy="19" r="2" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>

        {/* Footer */}
        <div className="project-list-footer">
          <div className="footer-brand">{t('projectList.brand')}</div>
          <div className="footer-links">
            <a href="#" className="footer-link">{t('projectList.footer.privacy')}</a>
            <a href="#" className="footer-link">{t('projectList.footer.terms')}</a>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="project-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="project-context-menu-item"
            onClick={() => {
              handleProjectClick(contextMenu.project.id);
              setContextMenu(null);
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            {t('projectList.contextMenu.open')}
          </div>
          <div
            className="project-context-menu-item danger"
            onClick={() => handleDeleteProject(contextMenu.project.id)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            {t('projectList.contextMenu.delete')}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        title={t('projectList.modal.title')}
        open={isModalOpen}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        okText={t('projectList.modal.create')}
        cancelText={t('projectList.modal.cancel')}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          autoComplete="off"
        >
          <Form.Item
            label={t('projectList.modal.projectName')}
            name="title"
            rules={[
              { required: true, message: t('projectList.modal.projectNameRequired') },
              { max: 100, message: t('projectList.modal.projectNameTooLong') },
            ]}
          >
            <Input placeholder={t('projectList.modal.projectNamePlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('projectList.modal.description')}
            name="description"
            rules={[
              { max: 500, message: t('projectList.modal.descriptionTooLong') },
            ]}
          >
            <Input.TextArea
              rows={4}
              placeholder={t('projectList.modal.descriptionPlaceholder')}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectList;
