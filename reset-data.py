import shutil, sqlite3, time, os

DB = r"D:/dsh_workplace/sybh/release/shiyan-binhai-forum/data/forum.db"
BAK = DB + ".bak-" + time.strftime("%Y%m%d-%H%M%S")
shutil.copy2(DB, BAK)
print("backup ->", BAK)

con = sqlite3.connect(DB)
con.execute("PRAGMA foreign_keys = ON")

# 从旧项目带来的用户内容：全部清空（保留管理员 #0001 用于后台管理）
tables = [
    "notifications", "messages", "friendships", "friend_requests",
    "likes", "comments", "poll_votes", "poll_options", "polls",
    "board_votes", "board_options", "boards", "posts",
    "announcements", "activities",
    "sessions", "captchas", "images",
]
for t in tables:
    n = con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
    con.execute(f"DELETE FROM {t}")
    print(f"{t:16s} -{n}")

n = con.execute("DELETE FROM users WHERE number <> 1").rowcount
print(f"{'users':16s} -{n}（保留 #0001 管理员）")

# 管理员昵称改中性、密码保持种子密码，首次登录后请自行修改
con.execute("UPDATE users SET nickname = '管理员', bio = '', grade = '', klass = '' WHERE number = 1")

# 标记已播种，避免运行时又把示例内容灌回来
con.execute(
    "INSERT OR REPLACE INTO settings (key, value) VALUES ('seeded', ?)",
    (str(int(time.time() * 1000)),),
)

# 自增序号归零，让新账号编号从 #0002 起连续
for t in ["posts", "comments", "boards", "board_options", "board_votes",
          "polls", "poll_options", "announcements", "activities",
          "friend_requests", "messages", "notifications", "users"]:
    try:
        con.execute("DELETE FROM sqlite_sequence WHERE name = ?", (t,))
    except sqlite3.OperationalError:
        pass

con.commit()

counts = {t: con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
          for t in ["users", "posts", "comments", "boards", "polls",
                    "announcements", "activities", "landmarks", "settings"]}
print("剩余：", counts)
con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
con.close()
