import {View} from 'react-native'
import {Trans, useLingui} from '@lingui/react/macro'

import {atoms as a} from '#/alf'
import * as Prompt from '#/components/Prompt'
import {Hourglass} from './Hourglass'

/**
 * Fork: a copy of the "time for making edits has ended" prompt from
 * `EditPostComposer`, so it can be previewed from Settings > Developer options
 * > NUX Triggers without waiting out the edit window. Keep it in step with the
 * prompt in `EditPostComposer.tsx` when upstream changes it.
 */
export function EditTimeUpPromptPreview({
  control,
}: {
  control: Prompt.PromptControlProps
}) {
  const {t: l} = useLingui()
  return (
    <Prompt.Outer control={control}>
      <View style={[a.align_center, a.pt_lg, a.pb_lg]}>
        <Hourglass />
      </View>
      <Prompt.Content>
        <Prompt.TitleText
          style={[a.self_center, a.text_center, a.pb_lg, {maxWidth: 240}]}>
          <Trans>The time for making edits has ended.</Trans>
        </Prompt.TitleText>
      </Prompt.Content>
      <Prompt.Actions>
        <Prompt.Action cta={l`Okay`} onPress={() => {}} color="primary" />
      </Prompt.Actions>
    </Prompt.Outer>
  )
}
