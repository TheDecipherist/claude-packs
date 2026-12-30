## Fixed

- base, `agents-held` hook and rule: with someone there, a turn with background agents still running ends only once a job that wakes the session within half an hour is scheduled (CronCreate, ScheduleWakeup), so a user who has left does not come back to unmerged work and a stalled agent [KWB-601]
