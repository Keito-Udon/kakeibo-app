-- メールアドレスを廃止してログインIDにする（006）。行は消さず、列の名前を変える
ALTER TABLE "User" RENAME COLUMN "email" TO "loginId";
ALTER INDEX "User_email_key" RENAME TO "User_loginId_key";

-- パスワードの再設定で、それ以前のログインを無効にするための番号
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
