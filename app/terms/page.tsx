import { LegalList, LegalPage, LegalSection } from "@/components/legal-page";
import { APP_NAME, OPERATOR_NAME } from "@/lib/app-info";

export default function TermsPage() {
  return (
    <LegalPage title="利用規約">
      <p>
        この規約は、{OPERATOR_NAME}（以下「運営者」）が提供する{APP_NAME}（以下「本サービス」）の利用条件を定めます。アカウントを作成した人は、この規約に同意したことになります。
      </p>

      <LegalSection heading="利用できる人">
        <p>13歳以上の方が利用できます。未成年の方は、保護者の同意を得て利用してください。</p>
      </LegalSection>

      <LegalSection heading="本サービスの内容">
        <p>
          グループで支出や入金を記録し、共有する家計簿です。お金を預かったり、送金や支払いをしたりする機能はありません。
        </p>
      </LegalSection>

      <LegalSection heading="アカウントの管理">
        <p>
          パスワードと復旧コードは、利用者が自分で管理してください。両方をなくすと、アカウントを利用できなくなることがあります。
        </p>
      </LegalSection>

      <LegalSection heading="禁止すること">
        <LegalList
          items={[
            "法令や公序良俗に反する行為",
            "他の人になりすます行為",
            "他の人の権利や個人の情報を侵害する内容の入力",
            "不正なアクセスや、本サービスに大きな負荷をかける行為",
            "招待されていないグループに参加しようとする行為",
          ]}
        />
        <p>違反した場合、運営者はアカウントの利用を止めることがあります。</p>
      </LegalSection>

      <LegalSection heading="通報">
        <p>
          不適切な書き込みや迷惑な行為は、ログイン後のメニューの「問い合わせ・通報」から知らせてください。運営者は内容を確認し、必要に応じて、記録の削除やアカウントの利用の停止をします。グループの管理者は、メンバーを除外できます。
        </p>
      </LegalSection>

      <LegalSection heading="サービスの変更と終了">
        <p>
          運営者は、本サービスの内容を変更したり、提供を終了したりすることがあります。終了する場合は、できるだけ前もって、この規約の画面に掲載します。
        </p>
      </LegalSection>

      <LegalSection heading="責任の範囲">
        <p>
          本サービスは無料で提供します。運営者は、不具合がないことや、記録が失われないことを保証しません。大切な記録は、別の方法でも残してください。グループのメンバー同士のお金のやり取りや争いは、当事者の間で解決してください。
        </p>
        <p>
          運営者の軽い過失によって利用者に損害が生じた場合、運営者の責任は、通常生じる直接の損害に限ります。運営者に故意または重大な過失がある場合は、この制限を適用しません。
        </p>
      </LegalSection>

      <LegalSection heading="規約の変更">
        <p>
          運営者は、必要な場合にこの規約を変更することがあります。変更する場合は、この画面の本文と最終更新日を更新し、重要な変更は内容と時期をこの画面に掲載します。
        </p>
      </LegalSection>

      <LegalSection heading="準拠法">
        <p>この規約には、日本の法律が適用されます。</p>
      </LegalSection>
    </LegalPage>
  );
}
