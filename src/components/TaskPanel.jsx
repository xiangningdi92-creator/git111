import React from "react";
import { Check, Plus, Trash2 } from "lucide-react";

export function TaskPanel({
  completedCount,
  newTask,
  onAddTask,
  onDeleteTask,
  onNewTaskChange,
  onToggleTask,
  progress,
  tasks,
}) {
  return (
    <section className="task-panel panel">
      <div className="panel-heading compact">
        <div>
          <p className="section-kicker">YOUR LITTLE LIST</p>
          <h2>今天想完成</h2>
        </div>
        <span className="count-label">
          {completedCount}/{tasks.length}
        </span>
      </div>
      <div className="progress-track" aria-label={`今日任务完成 ${progress}%`}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="task-list">
        {tasks.length === 0 && (
          <div className="empty-task">写下一个很小、现在就能开始的目标。</div>
        )}
        {tasks.map((task) => (
          <div className={`task-item ${task.done ? "done" : ""}`} key={task.id}>
            <button
              className="task-toggle"
              onClick={() => onToggleTask(task.id)}
              aria-label={task.done ? `恢复任务：${task.title}` : `完成任务：${task.title}`}
            >
              <span className="checkbox">{task.done && <Check size={13} />}</span>
              <span className="task-title">{task.title}</span>
              <small>{task.estimate}m</small>
            </button>
            <button
              className="task-delete"
              onClick={() => onDeleteTask(task.id)}
              aria-label={`删除任务：${task.title}`}
              title="删除任务"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      <form className="add-task" onSubmit={onAddTask}>
        <input
          value={newTask}
          onChange={(event) => onNewTaskChange(event.target.value)}
          placeholder="再加一个小目标..."
          aria-label="添加学习任务"
          maxLength={60}
        />
        <button type="submit" aria-label="添加任务" title="添加任务">
          <Plus size={18} />
        </button>
      </form>
    </section>
  );
}
