import type { Shortcut } from '../domain/types'

const s = (item: Shortcut) => item

export const shortcuts: Shortcut[] = [
  s({ id: 'prefix', category: 'essentials', difficulty: 'beginner', title: 'Send the prefix', description: 'Tell tmux the next key belongs to it.', keys: ['C-b'], mnemonic: 'B is the default boss key.' }),
  s({ id: 'help', category: 'essentials', difficulty: 'beginner', title: 'List key bindings', description: 'Open tmux’s built-in map of every active binding.', keys: ['C-b', '?'], mnemonic: 'Question mark means help.' }),
  s({ id: 'command-prompt', category: 'commands', difficulty: 'beginner', title: 'Open command prompt', description: 'Run a tmux command without leaving the current client.', keys: ['C-b', ':'], mnemonic: 'Like command mode in Vim.', command: ': command' }),
  s({ id: 'reload-config', category: 'commands', difficulty: 'advanced', title: 'Reload configuration', description: 'Re-read your tmux configuration after editing it.', keys: ['C-b', ':'], mnemonic: 'Source the file from command mode.', command: 'source-file ~/.tmux.conf' }),
  s({ id: 'show-messages', category: 'commands', difficulty: 'advanced', title: 'Show messages', description: 'Review recent tmux status and server messages.', keys: ['C-b', '~'], mnemonic: 'The tilde opens tmux’s message history.' }),

  s({ id: 'new-session', category: 'sessions', difficulty: 'beginner', title: 'Create a named session', description: 'Start a durable workspace you can leave and return to.', keys: ['$ tmux new -s work'], mnemonic: 'New session, named work.', command: 'tmux new -s work' }),
  s({ id: 'list-sessions', category: 'sessions', difficulty: 'beginner', title: 'List sessions', description: 'See every session currently running on the server.', keys: ['$ tmux ls'], mnemonic: 'ls lists sessions.', command: 'tmux ls' }),
  s({ id: 'detach', category: 'sessions', difficulty: 'beginner', title: 'Detach from session', description: 'Leave tmux running and return to the outer shell.', keys: ['C-b', 'd'], mnemonic: 'D for detach.', scenario: { prompt: 'Leave this session running in the background.', success: 'Detached. The session keeps running.', before: 'single', after: 'detached' } }),
  s({ id: 'attach', category: 'sessions', difficulty: 'beginner', title: 'Attach to session', description: 'Reconnect to the most recent tmux session.', keys: ['$ tmux attach'], mnemonic: 'Attach returns to your workspace.', command: 'tmux attach' }),
  s({ id: 'choose-session', category: 'sessions', difficulty: 'advanced', title: 'Choose session', description: 'Browse and switch between sessions interactively.', keys: ['C-b', 's'], mnemonic: 'S for sessions.', scenario: { prompt: 'Open the interactive session chooser.', success: 'Session tree opened.', before: 'single', after: 'windows' } }),
  s({ id: 'rename-session', category: 'sessions', difficulty: 'advanced', title: 'Rename session', description: 'Give the current session a clearer name.', keys: ['C-b', '$'], mnemonic: 'The session name is the top-level label.' }),

  s({ id: 'new-window', category: 'windows', difficulty: 'beginner', title: 'Create window', description: 'Add a new full-screen workspace to this session.', keys: ['C-b', 'c'], mnemonic: 'C for create.', scenario: { prompt: 'Create a fresh window in this session.', success: 'Window 2 created and selected.', before: 'single', after: 'windows' } }),
  s({ id: 'next-window', category: 'windows', difficulty: 'beginner', title: 'Next window', description: 'Move to the next window in the session.', keys: ['C-b', 'n'], mnemonic: 'N for next.', scenario: { prompt: 'Move to the next window.', success: 'Window 2 is now active.', before: 'windows', after: 'windows' } }),
  s({ id: 'previous-window', category: 'windows', difficulty: 'beginner', title: 'Previous window', description: 'Move back one window in the session.', keys: ['C-b', 'p'], mnemonic: 'P for previous.', scenario: { prompt: 'Move to the previous window.', success: 'Window 1 is active again.', before: 'windows', after: 'windows' } }),
  s({ id: 'last-window', category: 'windows', difficulty: 'beginner', title: 'Last window', description: 'Toggle back to the last active window.', keys: ['C-b', 'l'], mnemonic: 'L for last.' }),
  s({ id: 'choose-window', category: 'windows', difficulty: 'advanced', title: 'Choose window', description: 'Open an interactive window tree.', keys: ['C-b', 'w'], mnemonic: 'W for windows.' }),
  s({ id: 'rename-window', category: 'windows', difficulty: 'beginner', title: 'Rename window', description: 'Replace the current window title.', keys: ['C-b', ','], mnemonic: 'Comma edits the nearby window label.', scenario: { prompt: 'Rename the current window.', success: 'Window name editor opened.', before: 'windows', after: 'windows' } }),
  s({ id: 'window-number', category: 'windows', difficulty: 'beginner', title: 'Jump to window 0–9', description: 'Select a window directly by its index.', keys: ['C-b', '0…9'], mnemonic: 'The status bar already shows the number.', scenario: { prompt: 'Jump directly to window 2.', success: 'Window 2 selected.', before: 'windows', after: 'windows', keys: ['C-b', '2'] } }),
  s({ id: 'find-window', category: 'windows', difficulty: 'advanced', title: 'Find window', description: 'Search window names and visible pane content.', keys: ['C-b', 'f'], mnemonic: 'F for find.' }),
  s({ id: 'kill-window', category: 'windows', difficulty: 'advanced', title: 'Close window', description: 'Close the active window and all of its panes.', keys: ['C-b', '&'], mnemonic: 'Ampersand joins commands; here it ends the group.' }),

  s({ id: 'split-vertical', category: 'panes', difficulty: 'beginner', title: 'Split left / right', description: 'Divide the active pane into two side-by-side panes.', keys: ['C-b', '%'], mnemonic: '% has a vertical slash.', scenario: { prompt: 'Split the active pane into left and right halves.', success: 'Two side-by-side panes. New pane focused.', before: 'single', after: 'vertical' } }),
  s({ id: 'split-horizontal', category: 'panes', difficulty: 'beginner', title: 'Split top / bottom', description: 'Divide the active pane into two stacked panes.', keys: ['C-b', '"'], mnemonic: 'The quote marks sit side by side across a horizontal cut.', scenario: { prompt: 'Split the active pane into top and bottom halves.', success: 'Two stacked panes. New pane focused.', before: 'single', after: 'horizontal' } }),
  s({ id: 'focus-left', category: 'panes', difficulty: 'beginner', title: 'Focus pane left', description: 'Move keyboard focus to the pane on the left.', keys: ['C-b', 'Left'], mnemonic: 'Arrow points where focus goes.', scenario: { prompt: 'Move focus from the right pane to the left pane.', success: 'Left pane focused.', before: 'focus-right', after: 'focus-left' } }),
  s({ id: 'focus-right', category: 'panes', difficulty: 'beginner', title: 'Focus pane right', description: 'Move keyboard focus to the pane on the right.', keys: ['C-b', 'Right'], mnemonic: 'Arrow points where focus goes.', scenario: { prompt: 'Move focus from the left pane to the right pane.', success: 'Right pane focused.', before: 'focus-left', after: 'focus-right' } }),
  s({ id: 'cycle-pane', category: 'panes', difficulty: 'beginner', title: 'Cycle panes', description: 'Move focus to the next pane in display order.', keys: ['C-b', 'o'], mnemonic: 'O orbits through panes.', scenario: { prompt: 'Cycle focus to the other pane.', success: 'Focus moved to the next pane.', before: 'focus-left', after: 'focus-right' } }),
  s({ id: 'last-pane', category: 'panes', difficulty: 'beginner', title: 'Last pane', description: 'Toggle to the pane used immediately before this one.', keys: ['C-b', ';'], mnemonic: 'Semicolon toggles the recent location.' }),
  s({ id: 'show-pane-numbers', category: 'panes', difficulty: 'beginner', title: 'Show pane numbers', description: 'Overlay each pane index for direct selection.', keys: ['C-b', 'q'], mnemonic: 'Quickly choose by number.' }),
  s({ id: 'zoom-pane', category: 'panes', difficulty: 'beginner', title: 'Zoom pane', description: 'Temporarily expand the active pane to fill the window.', keys: ['C-b', 'z'], mnemonic: 'Z for zoom.', scenario: { prompt: 'Zoom the active pane to fill the window.', success: 'Active pane zoomed. Repeat to restore.', before: 'vertical', after: 'single' } }),
  s({ id: 'close-pane', category: 'panes', difficulty: 'beginner', title: 'Close pane', description: 'Close the active pane after confirmation.', keys: ['C-b', 'x'], mnemonic: 'X closes.', scenario: { prompt: 'Close the active pane.', success: 'Pane closed; remaining pane fills the window.', before: 'vertical', after: 'single' } }),
  s({ id: 'break-pane', category: 'panes', difficulty: 'advanced', title: 'Break pane into window', description: 'Promote the active pane into its own window.', keys: ['C-b', '!'], mnemonic: 'Exclamation breaks it out.' }),
  s({ id: 'layouts', category: 'panes', difficulty: 'advanced', title: 'Cycle layouts', description: 'Rotate through tmux’s preset pane arrangements.', keys: ['C-b', 'Space'], mnemonic: 'Space makes room differently.' }),
  s({ id: 'resize-pane', category: 'panes', difficulty: 'advanced', title: 'Resize pane', description: 'Nudge the active pane boundary in one direction.', keys: ['C-b', 'M-Arrow'], mnemonic: 'Meta plus arrow pushes the boundary.' }),

  s({ id: 'copy-mode', category: 'copy', difficulty: 'beginner', title: 'Enter copy mode', description: 'Freeze pane history so you can navigate and select text.', keys: ['C-b', '['], mnemonic: 'Opening bracket enters history.', scenario: { prompt: 'Enter copy mode to inspect terminal history.', success: 'Copy mode active. Scrollback is now navigable.', before: 'single', after: 'copy' } }),
  s({ id: 'paste-buffer', category: 'copy', difficulty: 'beginner', title: 'Paste buffer', description: 'Insert the most recently copied tmux buffer.', keys: ['C-b', ']'], mnemonic: 'Closing bracket brings the text back.' }),
  s({ id: 'search-copy', category: 'copy', difficulty: 'advanced', title: 'Search backward', description: 'Search terminal history while in copy mode.', keys: ['/'], mnemonic: 'Slash searches, as in less and Vim.', scenario: { prompt: 'In copy mode, start a backward search.', success: 'Search prompt opened.', before: 'copy', after: 'copy' } }),
  s({ id: 'copy-selection', category: 'copy', difficulty: 'advanced', title: 'Copy selection', description: 'Copy the active selection and leave copy mode.', keys: ['Enter'], mnemonic: 'Enter confirms the selection.' }),
]

export const categories = [
  { id: 'all', label: 'All systems' },
  { id: 'essentials', label: 'Essentials' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'windows', label: 'Windows' },
  { id: 'panes', label: 'Panes' },
  { id: 'copy', label: 'Copy mode' },
  { id: 'commands', label: 'Commands' },
] as const
