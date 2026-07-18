
-- Toggle a persistent terminal at the bottom
-- local term_buf = nil
-- local term_win = nil

-- local function toggle_terminal()
-- 	-- Terminal window currently visible -> just hide it
-- 	if term_win and vim.api.nvim_win_is_valid(term_win) then
-- 		vim.api.nvim_win_hide(term_win)
-- 		term_win = nil
-- 		return
-- 	end
--
-- 	-- Terminal buffer exists but window is closed -> reopen it
-- 	if term_buf and vim.api.nvim_buf_is_valid(term_buf) then
-- 		vim.cmd("split | resize 20")
-- 		vim.api.nvim_win_set_buf(0, term_buf)
-- 		term_win = vim.api.nvim_get_current_win()
-- 	else
-- 		-- No terminal yet -> create one
-- 		vim.cmd("split | resize 20 | terminal")
-- 		term_buf = vim.api.nvim_get_current_buf()
-- 		term_win = vim.api.nvim_get_current_win()
-- 	end
--
-- 	vim.cmd("startinsert")
-- end


-- -- create terminal on entering neovim
-- vim.api.nvim_create_autocmd("VimEnter", {
-- 	callback = function()
-- 		vim.cmd("below terminal")
-- 		vim.cmd("mark T")
-- 		vim.api.nvim_buf_set_name(0, "Terminal")
-- 		vim.cmd("hide")
-- 	end,
-- })

-- vim.keymap.set("n", "<C-CR>", ":split | resize 20 | term<CR>A", opts)
