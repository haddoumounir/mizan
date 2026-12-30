'use client'

import {
  BlockStateProvider,
  type BlockStateProps,
  getBlockState,
} from '@workspace/ui/components/dashboardblocks/block-state'
import {
  KPI,
  KPIChange,
  type KPIFormat,
  KPITitle,
  KPIValue,
} from '@workspace/ui/components/dashboardblocks/kpi'

import { Card, CardContent } from '@workspace/ui/components/card'

interface KPI1Props extends BlockStateProps {
  /** `points` for the change of a percentage. */
  changeType?: 'percent' | 'points'
  comparison: string
  format?: KPIFormat
  previous?: number
  title: string
  /** Leave out to show the empty state. */
  value?: number
}

const exampleProps: KPI1Props = {
  comparison: 'last month',
  format: 'currency',
  previous: 37_660,
  title: 'Total revenue',
  value: 45_231,
}

const KPI1 = (props: KPI1Props) => {
  const { changeType, comparison, format, previous, errorMessage, status, title, value } = props

  return (
    <BlockStateProvider errorMessage={errorMessage} state={getBlockState(status, value)}>
      <Card>
        <CardContent>
          <KPI className='gap-1'>
            <KPITitle>{title}</KPITitle>
            <KPIValue value={value} format={format} animated />
            <KPIChange changeType={changeType} comparison={comparison} previous={previous} value={value} />
          </KPI>
        </CardContent>
      </Card>
    </BlockStateProvider>
  )
}

export { KPI1, exampleProps as kpi1ExampleProps, type KPI1Props }
