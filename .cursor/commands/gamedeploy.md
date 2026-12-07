# gamedeploy

Merge and deploy the current branch safely. Follow `.claude/skills/gamedeploy/SKILL.md` phase by phase:
1. Gather facts (the diff against `origin/main` and the open PR).
2. Write the `docs/DEPLOY_LOG.md` entry with a reflection.
3. Update README, GODOT_PORT and `progress.md`.
4. Update code comments, and the shared memory in `docs/AI_MEMORY.md` along with the other agents' instruction files.
5. Run `bash .claude/skills/gamedeploy/scripts/preflight.sh` and fix every BLOCK line.
6. Merge through the GitHub API only after it prints READY TO MERGE.
7. Run `bash .claude/skills/gamedeploy/scripts/verify_live.sh`.
8. Report to the owner.

If you can't reach GitHub, stop after step 5 and ask the owner to merge.
